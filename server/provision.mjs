// Prepara una instalación de Aula por alumno. No inicia contenedores ni necesita acceso a Docker o al proveedor.
import { createPrivateKey, X509Certificate } from 'node:crypto'
import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { isIPv4 } from 'node:net'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

class SetupError extends Error {}
function check(condition, message) { if (!condition) throw new SetupError(message) }

function field(value, name) {
  check(typeof value === 'string' && value && value.trim() === value && !/[\x00-\x1f\x7f]/.test(value), 'Invalid ' + name)
  return value
}
function label(value) {
  check(/^[a-z][a-z0-9-]{0,30}[a-z0-9]$/.test(field(value, 'id')), 'Use 2–32 lowercase letters, digits or hyphens for project and student IDs')
  return value
}
function endpoint(value, issuer = false) {
  const raw = field(value, issuer ? 'issuer' : 'origin')
  let url
  try { url = new URL(raw) } catch { throw new SetupError('Invalid HTTPS URL') }
  check(url.protocol === 'https:' && !url.username && !url.password && !/[?#\\]/.test(raw) && !url.hostname.endsWith('.'), 'Expected a plain HTTPS URL')
  if (issuer) check(!url.pathname.includes('/.well-known/'), 'Use the issuer identifier, not a discovery document')
  else {
    check((url.origin === raw || url.origin + '/' === raw) && !isIPv4(url.hostname) && url.hostname.length <= 253 && /\.[a-z][a-z0-9-]*$/.test(url.hostname) &&
      url.hostname.split('.').every(x => /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/.test(x)), 'Expected an HTTPS DNS origin without a path')
  }
  return url
}
function tlsFiles(row, hostname, keys) {
  const certFile = field(row.certFile, 'certFile')
  const keyFile = field(row.keyFile, 'keyFile')
  check([certFile, keyFile].every(path => isAbsolute(path) && !path.includes('$')), 'Use absolute TLS paths without Compose variables')
  check((statSync(keyFile).mode & 0o077) === 0, 'TLS private keys must be owner-only (0600)')
  let cert, key
  try {
    cert = new X509Certificate(readFileSync(certFile))
    key = createPrivateKey(readFileSync(keyFile))
  } catch { throw new SetupError('Cannot read the TLS certificate and key') }
  check(cert.checkHost(hostname, { subject: 'never', wildcards: false }) && cert.checkPrivateKey(key), 'Expected a matching host certificate and key')
  check(Date.parse(cert.validFrom) <= Date.now() && Date.now() < Date.parse(cert.validTo), 'TLS certificate outside its validity period')
  const fingerprint = cert.publicKey.export({ type: 'spki', format: 'der' }).toString('hex')
  check(!keys.has(fingerprint), 'Use a separate TLS key for each HTTPS service')
  keys.add(fingerprint)
  return { certFile, keyFile }
}

export function prepare(manifest) {
  const { project, issuer, bindAddress, timeZone, students, portal } = manifest
  label(project)
  check(isIPv4(bindAddress) && /^(?:127\.|10\.|192\.168\.|172\.(?:1[6-9]|2[0-9]|3[01])\.)/.test(bindAddress), 'Bind to a private IPv4 address or loopback')
  const hosts = new Set([endpoint(issuer, true).hostname])
  try { new Intl.DateTimeFormat('en', { timeZone: field(timeZone, 'timeZone') }) } catch { throw new SetupError('Invalid timeZone') }
  check(Array.isArray(students) && students.length > 0, 'Expected a nonempty students list')
  const ports = new Set(), keys = new Set(), clients = new Set(), secrets = new Set()
  const subjects = new Set(), identities = new Set(), directory = []
  const files = new Map()
  const compose = { name: project, services: {}, volumes: {}, networks: {}, secrets: {} }

  function add(service, row, account) {
    check(!files.has(service), 'Duplicate student id')
    const url = endpoint(row.origin)
    const port = url.port || '443'
    check(!hosts.has(url.hostname) && !ports.has(port), 'Use distinct HTTPS hostnames and host ports')
    hosts.add(url.hostname)
    ports.add(port)
    const clientId = field(row.clientId, 'clientId')
    const clientSecret = field(row.clientSecret, 'clientSecret')
    check(!clients.has(clientId) && !secrets.has(clientSecret), 'Use distinct confidential OIDC clients and secrets')
    clients.add(clientId)
    secrets.add(clientSecret)
    const { certFile, keyFile } = tlsFiles(row, url.hostname, keys)
    const oidc = { issuer, origin: url.origin, ...account, clientId, clientSecret, tailscale: false, address: '0.0.0.0', port: 8443,
      certFile: '/run/secrets/aula-tls.crt', keyFile: '/run/secrets/aula-tls.key' }
    files.set(service, oidc)
    function secret(suffix, file, target) {
      const source = service + '-' + suffix
      compose.secrets[source] = { file }
      return { source, target }
    }
    compose.volumes[service] = {}
    compose.networks[service] = {}
    compose.services[service] = {
      image: '${AULA_SERVER_IMAGE:?Set a server image with directory support}',
      restart: 'unless-stopped', stop_grace_period: '20s', shm_size: '1gb',
      environment: { TZ: timeZone, AULA_OIDC_CONFIG: '/run/secrets/aula-oidc.json' },
      networks: [service], volumes: [service + ':/data'],
      ports: [{ target: 8443, published: port, host_ip: bindAddress, protocol: 'tcp' }],
      secrets: [secret('oidc', './' + service + '.json', 'aula-oidc.json'),
        secret('cert', certFile, 'aula-tls.crt'), secret('key', keyFile, 'aula-tls.key')]
    }
  }

  for (const student of students) {
    const subject = field(student.subject, 'subject')
    const identity = student.portalSubject === undefined ? subject : field(student.portalSubject, 'portalSubject')
    check(!subjects.has(subject) && !identities.has(identity), 'Duplicate OIDC account')
    subjects.add(subject)
    identities.add(identity)
    add('library-' + label(student.id), student, { subject })
    directory.push({ subject: identity, origin: student.origin })
  }
  if (portal !== undefined) add('portal', portal, { directory })
  return { compose, files }
}

const checkout = realpathSync(fileURLToPath(new URL('..', import.meta.url)))
function outside(path) {
  const rel = relative(checkout, path)
  check(rel === '..' || rel.startsWith('..' + sep) || isAbsolute(rel), 'Keep the roster and generated files outside the checkout')
  return path
}
export function writeSetup(plan, output) {
  const path = outside(join(realpathSync(dirname(resolve(output))), basename(resolve(output))))
  mkdirSync(path, { mode: 0o700 }) // un destino nuevo: nunca sustituir secretos de una instalación existente
  const write = (name, value) => writeFileSync(join(path, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
  for (const [id, config] of plan.files) write(id + '.json', config)
  write('compose.json', plan.compose)
}

// Diagnóstico desde el otro extremo de WireGuard. No sigue redirecciones ni inicia un flujo de autenticación.
export async function probe(origin, request = fetch) {
  const url = endpoint(origin)
  for (const [path, statuses] of [['/auth/session', [200]], ['/admin/status', [404]], ['/events', [401, 404]]]) {
    const response = await request(new URL(path, url), { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(8000) })
    await response.body?.cancel()
    check(statuses.includes(response.status) && response.headers.get('cache-control') === 'no-store', 'Unexpected response at ' + path)
    if (path === '/auth/session') check(response.headers.get('content-security-policy')?.includes("frame-ancestors 'none'") &&
      response.headers.get('content-type')?.startsWith('text/html'), 'Expected the Aula sign-in page')
  }
}

async function run([action, file, output, ...extra]) {
  if (action === 'probe' && file && !output) {
    await probe(file)
    console.log('HTTPS sign-in reachable. Console and anonymous events blocked.')
    return
  }
  check(file && !extra.length && (action === 'check' && !output || action === 'write' && output),
    'Usage: node server/provision.mjs check roster.json | write roster.json NEW_DIRECTORY | probe HTTPS_ORIGIN')
  const roster = outside(realpathSync(file))
  check((statSync(roster).mode & 0o077) === 0, 'Keep the roster owner-only (0600)')
  let manifest
  try { manifest = JSON.parse(readFileSync(roster, 'utf8')) } catch { throw new SetupError('Cannot read the roster JSON') }
  const plan = prepare(manifest)
  if (output) writeSetup(plan, output)
  const keyFiles = Object.entries(plan.compose.secrets).filter(([id]) => id.endsWith('-key'))
  if (process.getuid?.() !== 1000 || keyFiles.some(([, secret]) => statSync(secret.file).uid !== 1000)) {
    console.warn('Before Compose starts, ensure container UID 1000 can read the individual OIDC files and TLS keys. Keep them owner-only.')
  }
  console.log((output ? 'Prepared ' : 'Checked ') + plan.files.size + ' isolated HTTPS services.')
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  run(process.argv.slice(2)).catch((err) => {
    console.error(err instanceof SetupError ? err.message : 'Could not prepare or reach Aula. Check permissions, paths, DNS and TLS.')
    process.exitCode = 1
  })
}
