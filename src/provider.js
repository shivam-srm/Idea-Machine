export const providerStorageKey = 'idea-machine-provider-v1'

export const defaultProvider = {
  mode: 'server',
  serverUrl: '',
  endpoint: '',
  model: '',
}

export function readProviderSettings(storage = globalThis.localStorage) {
  try {
    const saved = JSON.parse(storage?.getItem(providerStorageKey))
    if (!saved || !['server', 'custom', 'local'].includes(saved.mode))
      return defaultProvider
    return {
      mode: saved.mode,
      serverUrl: typeof saved.serverUrl === 'string' ? saved.serverUrl : '',
      endpoint: typeof saved.endpoint === 'string' ? saved.endpoint : '',
      model: typeof saved.model === 'string' ? saved.model : '',
    }
  } catch {
    return defaultProvider
  }
}

export function saveProviderSettings(
  settings,
  storage = globalThis.localStorage,
) {
  try {
    storage?.setItem(
      providerStorageKey,
      JSON.stringify({
        mode: settings.mode,
        serverUrl: settings.serverUrl,
        endpoint: settings.endpoint,
        model: settings.model,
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
}) {
  if (!['server', 'custom', 'local'].includes(mode))
    return 'Choose a generation provider.'
  if (mode === 'server') {
    if (!serverUrl.trim()) return ''
    let url
    try {
      url = new URL(serverUrl)
    } catch {
      return 'Enter a complete backend URL.'
    }
    if (
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash
    )
      return 'Use only the backend origin, without credentials or a path.'
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
    if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
      return 'The backend must use HTTPS, except for localhost development.'
    return ''
  }
  if (!model.trim()) return 'Enter the model name.'

  let url
  try {
    url = new URL(endpoint)
  } catch {
    return 'Enter a complete API URL.'
  }
  if (url.username || url.password || url.search || url.hash)
    return 'Keep credentials and query parameters out of the API URL.'
  if (mode === 'custom' && url.protocol !== 'https:')
    return 'Custom API endpoints must use HTTPS.'
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (
    mode === 'local' &&
    (!loopback || !['http:', 'https:'].includes(url.protocol))
  )
    return 'Local APIs must use localhost, 127.0.0.1 or ::1.'
  return ''
}
