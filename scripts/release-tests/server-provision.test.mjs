// Configuraciones de prueba fuera del proyecto. No se necesitan cuentas, una red privada ni el daemon de Docker.
import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { prepare, probe, writeSetup } from '../../server/provision.mjs'

const dir = mkdtempSync(join(tmpdir(), 'aula-provision-'))
after(() => rmSync(dir, { recursive: true, force: true }))

function fixture(id, port) {
  const host = id + '.study.example'
  const certFile = join(dir, id + '.crt'), keyFile = join(dir, id + '.key'), conf = join(dir, id + '.conf')
  writeFileSync(conf, '[req]\nprompt=no\ndistinguished_name=dn\nx509_extensions=ext\n[dn]\nCN=' + host + '\n[ext]\nsubjectAltName=DNS:' + host + '\n')
  execFileSync('openssl', ['req', '-new', '-x509', '-nodes', '-days', '1', '-newkey', 'ec', '-pkeyopt', 'ec_paramgen_curve:prime256v1',
    '-keyout', keyFile, '-out', certFile, '-config', conf], { stdio: 'pipe' })
  chmodSync(keyFile, 0o600)
  return { origin: 'https://' + host + ':' + port, certFile, keyFile, clientId: 'client-' + id, clientSecret: 'fixture-only-' + id }
}
const sam = { id: 'sam', subject: 'user-sam', ...fixture('sam', 8444) }
const ana = { id: 'ana', subject: 'user-ana', portalSubject: 'pairwise-ana', ...fixture('ana', 8443) }
const manifest = { project: 'study', issuer: 'https://id.example', bindAddress: '10.8.0.1', timeZone: 'Europe/Madrid',
  students: [ana, sam], portal: fixture('entry', 9443) }

test('cada biblioteca tiene sus propios datos, red, puerto y secretos y el portal no recibe sus claves', () => {
  const plan = prepare(manifest)
  const root = join(dir, 'generated')
  writeSetup(plan, root)
  assert.throws(() => writeSetup(plan, root), { code: 'EEXIST' })
  assert.equal(statSync(root).mode & 0o777, 0o700)
  const json = readFileSync(join(root, 'compose.json'), 'utf8')
  const { name, services, secrets } = JSON.parse(json)
  assert.equal(name, manifest.project)
  assert.doesNotMatch(json, /user-|pairwise-|fixture-only-|client-/)
  assert.deepEqual(Object.keys(services), ['library-ana', 'library-sam', 'portal'])
  const ports = new Set()
  for (const [id, service] of Object.entries(services)) {
    assert.deepEqual(service.networks, [id])
    assert.deepEqual(service.volumes, [id + ':/data'])
    assert.equal(service.ports.length, 1)
    assert.equal(service.ports[0].host_ip, manifest.bindAddress)
    ports.add(service.ports[0].published)
    assert.equal(service.secrets.length, 3)
    assert.ok(service.secrets.every(s => s.source.startsWith(id + '-') && secrets[s.source]))
    assert.equal(statSync(join(root, id + '.json')).mode & 0o777, 0o600)
  }
  assert.equal(ports.size, 3)
  const entry = JSON.parse(readFileSync(join(root, 'portal.json'), 'utf8'))
  assert.deepEqual(entry.directory, [{ subject: ana.portalSubject, origin: ana.origin }, { subject: sam.subject, origin: sam.origin }])
  assert.doesNotMatch(JSON.stringify(entry), /user-ana|fixture-only-(ana|sam)/)
  assert.equal(entry.tailscale, false)
  const library = JSON.parse(readFileSync(join(root, 'library-ana.json'), 'utf8'))
  assert.equal(library.subject, ana.subject)
  assert.equal(library.tailscale, false)
  assert.doesNotMatch(JSON.stringify(library), /pairwise-ana|sam|entry/)
  assert.equal(prepare({ ...manifest, portal: undefined }).files.size, 2)
  if (spawnSync('docker', ['compose', 'version'], { stdio: 'ignore' }).status === 0) {
    execFileSync('docker', ['compose', '-f', join(root, 'compose.json'), 'config', '--quiet'],
      { env: { ...process.env, AULA_SERVER_IMAGE: 'aula-server:fixture' }, stdio: 'pipe' })
  }
})

test('rechaza tareas que mezclarían cuentas, puertos, claves u orígenes', () => {
  for (const change of [
    { project: '../study' }, { bindAddress: '0.0.0.0' }, { bindAddress: '203.0.113.4' }, { issuer: 'http://id.example' },
    { portal: { ...manifest.portal, origin: 'https://ana.study.example:9000' } },
    ...[{ subject: ana.subject }, { portalSubject: ana.portalSubject }, { id: ana.id }, { clientId: ana.clientId },
      { clientSecret: ana.clientSecret }, { keyFile: ana.keyFile }, { certFile: ana.certFile }, { origin: 'https://sam.study.example:8443' },
      { origin: sam.origin + '/callback' }, { origin: 'https://sam:secret@sam.study.example:8444' }, { origin: 'https://sam.study.example:8444/?token=secret' }
    ].map(patch => ({ students: [ana, { ...sam, ...patch }] }))
  ]) assert.throws(() => prepare({ ...manifest, ...change }))
})

test('la consola comprueba permisos y no imprime valores del censo o secretos al fallar', () => {
  const file = join(dir, 'roster.json')
  const run = () => spawnSync(process.execPath, ['server/provision.mjs', 'check', file], { encoding: 'utf8' })
  writeFileSync(file, JSON.stringify(manifest), { mode: 0o600 })
  assert.equal(run().status, 0)
  chmodSync(file, 0o644)
  assert.equal(run().status, 1)
  chmodSync(file, 0o600)
  writeFileSync(file, JSON.stringify({ ...manifest, issuer: 'private-issuer-value' }))
  const result = run()
  assert.equal(result.status, 1)
  assert.doesNotMatch(result.stderr + result.stdout, /private-issuer-value|fixture-only-|user-sam/)
})

test('el diagnóstico HTTPS no sigue redirecciones, no usa cuentas y detecta rutas sensibles abiertas', async () => {
  const paths = []
  const request = async (url, opts) => {
    assert.equal(url.origin, ana.origin)
    assert.equal(opts.credentials, 'omit')
    assert.equal(opts.redirect, 'manual')
    paths.push(url.pathname)
    return new Response(null, { status: url.pathname === '/auth/session' ? 200 : url.pathname === '/events' ? 401 : 404,
      headers: { 'cache-control': 'no-store', 'content-type': 'text/html', 'content-security-policy': "frame-ancestors 'none'" } })
  }
  await probe(ana.origin, request)
  assert.deepEqual(paths, ['/auth/session', '/admin/status', '/events'])
  await assert.rejects(probe('http://ana.study.example', request))
  await assert.rejects(probe(ana.origin + '/?code=private', request))
  await assert.rejects(probe(ana.origin, async () => new Response(null, { status: 302 })))
  await assert.rejects(probe(ana.origin, async (url, opts) => url.pathname === '/events' ? new Response(null, { status: 200 }) : request(url, opts)))
})
