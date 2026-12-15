import { RENTAL_LOAD_CONTEXTS, tunnelBaseURL, type TunnelModelAction, type TunnelModelState } from '@shared/ai/rentedGPU'
import { AulaError } from '../errors'
import { obj, str, tryParseJSON } from './core/json'
import { defaultHTTPOptions, type FetchFn } from './http/options'
import { requestData } from './http/requester'

function unknownModel(): AulaError {
  return new AulaError('tunnel_model_unavailable', 'Ollama')
}

function validate(args: TunnelModelAction): void {
  if (!args || typeof args.model !== 'string' || args.model.length > 240 || args.model.includes('..') ||
      !/^(?:[a-zA-Z0-9][a-zA-Z0-9_.-]*\/)?[a-zA-Z0-9][a-zA-Z0-9_.-]*(?::[a-zA-Z0-9][a-zA-Z0-9_.-]*)?$/.test(args.model) ||
      /(?:^|[:-])cloud(?:$|[:.-])/i.test(args.model) || !['inspect', 'load', 'unload'].includes(args.action)) throw unknownModel()
  if (args.action === 'load' && args.context !== undefined && !RENTAL_LOAD_CONTEXTS.some((n) => n === args.context)) throw unknownModel()
}

/** Solo Ollama en el túnel local. No se envían claves, consultas ni comandos de terminal. */
export async function tunnelModel(args: TunnelModelAction, fetch?: FetchFn): Promise<TunnelModelState> {
  validate(args)
  const origin = new URL(tunnelBaseURL(args.port)).origin
  const options = defaultHTTPOptions({ maxRetries: 0, ...(fetch ? { fetch } : {}) })
  const { model, action } = args
  async function call(path: 'tags' | 'ps' | 'generate', body?: object) {
    try {
      const response = await requestData(origin + '/api/' + path, {
        credentials: 'omit', method: body ? 'POST' : 'GET',
        headers: { Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {})
      }, options, { provider: 'Ollama', model }, body ? 90 : 8)
      return obj(tryParseJSON(new TextDecoder().decode(response.body)))
    } catch {
      throw unknownModel()
    }
  }

  // Sin una instalación local comprobada en ese puerto, nunca enviar un POST.
  const tags = await call('tags')
  if (!Array.isArray(tags?.models)) throw unknownModel()
  const installed = tags.models.map(obj).find((row) => row?.name === model)
  if (!installed || installed.remote_host !== undefined || installed.remote_model !== undefined || (installed.model && installed.model !== model)) throw unknownModel()
  const quant = str(obj(installed.details)?.quantization_level)

  async function status(): Promise<TunnelModelState> {
    const data = await call('ps')
    if (!Array.isArray(data?.models)) throw unknownModel()
    const loaded = data.models.map(obj)
    if (loaded.some((row) => !row || !str(row.name))) throw unknownModel()
    const current = loaded.find((row) => row?.name === model)
    const bytes = current?.size_vram
    const context = current?.context_length
    return {
      loaded: !!current,
      vramBytes: typeof bytes === 'number' && Number.isSafeInteger(bytes) && bytes >= 0 ? bytes : undefined,
      context: typeof context === 'number' && Number.isSafeInteger(context) && context > 0 ? context : undefined,
      quantization: quant && /^[a-zA-Z0-9_.-]{1,24}$/.test(quant) ? quant : undefined
    }
  }

  const before = await status()
  if (action === 'inspect' || (action === 'unload' && !before.loaded)) return before
  const response = await call('generate', {
    model, stream: false, keep_alive: action === 'load' ? '5m' : 0,
    ...(action === 'load' && args.context ? { options: { num_ctx: args.context } } : {})
  })
  if (response?.done !== true || response.error) throw unknownModel()
  return status()
}
