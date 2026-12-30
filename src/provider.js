import { nvidiaQwen } from '../shared.js'
import { apiFormats, authTypes, needsModel } from '../api.js'

export const providerStorageKey = 'idea-machine-provider-v1'

export const defaultProvider = {
  mode: 'server',
  serverUrl: '',
  endpoint: '',
  model: '',
}

export const isLocalApp = () =>
  ['localhost', '127.0.0.1', '[::1]'].includes(globalThis.location?.hostname)

// Recognize NVIDIA Build model pages, including links copied from the API reference.
export function normalizeCustomProvider({ endpoint, model, format = 'auto' }) {
  if (!['auto', 'chat'].includes(format)) return { endpoint, model }
  const catalog =
    /^https:\/\/build\.nvidia\.com\/([\w.-]+\/[\w.-]+)(?:\/(?:apireference|build|modelcard|playground))?\/?$/i.exec(
      endpoint.trim(),
    )
  if (catalog) return { endpoint: nvidiaQwen.endpoint, model: catalog[1].toLowerCase() }
  if (
    /^https:\/\/integrate\.api\.nvidia\.com(?:\/v1(?:\/chat\/completions)?)?\/?$/i.test(
      endpoint.trim(),
    )
  ) {
    const name = model.trim().toLowerCase()
    if (['qwen4-35b-a3b', nvidiaQwen.model].includes(name)) return nvidiaQwen
  }
  return { endpoint, model }
}

export function readProviderSettings(storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage
    const saved = JSON.parse(storage?.getItem(providerStorageKey))
    if (!saved || !['server', 'custom', 'local'].includes(saved.mode)) return defaultProvider
    const provider = {
      mode: saved.mode,
      serverUrl: typeof saved.serverUrl === 'string' ? saved.serverUrl : '',
      endpoint: typeof saved.endpoint === 'string' ? saved.endpoint : '',
      model: typeof saved.model === 'string' ? saved.model : '',
      ...(Object.hasOwn(apiFormats, saved.format) && { format: saved.format }),
      ...(Object.hasOwn(authTypes, saved.auth) && { auth: saved.auth }),
    }
    if (provider.mode === 'custom') return { ...provider, ...normalizeCustomProvider(provider) }
    return provider
  } catch {
    return defaultProvider
  }
}

export function saveProviderSettings(settings, storage) {
  try {
    if (storage === undefined) storage = globalThis.localStorage
    storage?.setItem(
      providerStorageKey,
      JSON.stringify({
        mode: settings.mode,
        serverUrl: settings.serverUrl,
        endpoint: settings.endpoint,
        model: settings.model,
        format: settings.format,
        auth: settings.auth,
      }),
    )
    return !!storage
  } catch {
    return false
  }
}

export function validateProviderSettings({
  mode,
  serverUrl = '',
  endpoint,
  model,
  format = 'auto',
  auth = 'auto',
}) {
  if (!['server', 'custom', 'local'].includes(mode)) return 'Choose a generation provider.'
  if (mode === 'server') {
    if (!serverUrl.trim()) return ''
    let url
    try {
      url = new URL(serverUrl)
    } catch {
      return 'Enter a complete backend URL.'
    }
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash)
      return 'Use only the backend origin, without credentials or a path.'
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
      return 'The backend must use HTTPS, except for localhost development.'
    return ''
  }
  if (!Object.hasOwn(apiFormats, format) || !Object.hasOwn(authTypes, auth))
    return 'Choose an API format and key header.'

  let url
  try {
    url = new URL(endpoint)
  } catch {
    return 'Enter a complete API URL.'
  }
  if (url.username || url.password || url.search || url.hash)
    return 'Keep credentials and query parameters out of the API URL.'
  if (mode === 'custom' && url.protocol !== 'https:') return 'Custom API endpoints must use HTTPS.'
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (mode === 'custom' && loopback) return 'Choose Local API for a localhost endpoint.'
  if (mode === 'local' && (!loopback || !['http:', 'https:'].includes(url.protocol)))
    return 'Local APIs must use localhost, 127.0.0.1 or ::1.'
  if (needsModel(endpoint, format) && (typeof model !== 'string' || !model.trim()))
    return 'Enter the model name.'
  return ''
}
