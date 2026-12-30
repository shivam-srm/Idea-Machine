import { requestBrowserIdeas } from './browser-api.js'
import { isDraft } from './content.js'
import { isLocalApp, validateProviderSettings } from './provider.js'
import { customRoute, isNvidiaQwen } from '../shared.js'

const messages = {
  start: 'Preparing your draft…',
  ideas: 'Generating your ideas…',
  titles: 'Exploring title ideas…',
  description: 'Writing the description…',
  hashtags: 'Choosing hashtags…',
}

function serverResult(data) {
  if (typeof data?.error === 'string' && data.error) return { error: data.error }
  if (!isDraft(data))
    return {
      error: 'The app server returned an invalid draft. Check the backend URL in API settings.',
    }
  const { titles, description, hashtags, source } = data
  return { titles, description, hashtags, ...(source && { source }) }
}

export async function requestIdeas(input, signal, report, provider, apiKey) {
  const relay = provider?.mode === 'custom' && isLocalApp()
  if (!relay && provider?.mode && provider.mode !== 'server')
    return requestBrowserIdeas(provider, apiKey, input, signal, report)

  if (relay && isNvidiaQwen(provider.endpoint, provider.model) && !apiKey)
    throw new Error('Enter your NVIDIA key in API settings. Keys are cleared when you reload.')
  const backend = !relay && provider?.serverUrl?.trim()
  const problem = validateProviderSettings(provider || { mode: 'server' })
  if (problem) throw new Error(problem)
  const endpoint = relay
    ? customRoute
    : backend
      ? new URL('/api/generate', backend).href
      : '/api/generate'
  const { endpoint: url, model, format, auth } = provider || {}
  const body = JSON.stringify(
    relay ? { input, provider: { endpoint: url, model, format, auth } } : input,
  )
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(80000)])
  let response
  for (let attempt = 0; ; attempt++) {
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/x-ndjson',
          ...(relay && apiKey && { Authorization: 'Bearer ' + apiKey }),
        },
        redirect: 'error',
        body,
        signal: deadline,
      })
    } catch (error) {
      if (signal.aborted) throw error
      if (relay)
        throw new Error(
          'Cannot reach the local Idea Machine server. Check that npm start is running.',
        )
      if (backend)
        throw new Error('Cannot reach the Node backend. Check its URL and CORS_ORIGIN setting.')
      throw error
    }
    if (
      response.status === 404 ||
      response.status === 405 ||
      (response.ok && response.headers.get('Content-Type')?.includes('text/html'))
    ) {
      await response.body?.cancel()
      if (relay)
        return {
          error: 'The custom API route is missing. Open the Node app started with npm start.',
        }
      return {
        needsProvider: !backend,
        error:
          'No generation API found here. Open API settings to choose Custom API or enter your app server URL.',
      }
    }
    if (response.status !== 429) break
    const rejection = await response.json().catch(() => null)
    // A cancelled inference can still be releasing its context. Never retry a quota rejection.
    if (rejection?.code !== 'busy' || attempt >= 3) {
      if (typeof rejection?.error === 'string' && rejection.error) return { error: rejection.error }
      return { error: 'Too many requests. Please try again later.' }
    }
    report('Waiting for the generator…')
    await new Promise((resolve) => setTimeout(resolve, 1100))
    deadline.throwIfAborted()
  }
  if (!response.ok || !response.headers.get('Content-Type')?.includes('ndjson')) {
    const data = await response.json().catch(() => null)
    if (!relay && !backend && response.status === 503 && data?.code === 'no_provider')
      return { needsProvider: true, error: data.error }
    if (!response.ok && !(typeof data?.error === 'string' && data.error))
      return { error: `The app server request failed (${response.status}). Please try again.` }
    return serverResult(data)
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let pending = ''
  while (true) {
    const { done, value } = await reader.read()
    pending += done ? '\n' : value
    const lines = pending.split('\n')
    pending = lines.pop()
    for (const line of lines) {
      if (!line.trim()) continue
      const event = JSON.parse(line)
      if (event.error || event.draft) return serverResult(event.draft ?? event)
      if (Object.hasOwn(messages, event.stage)) report(messages[event.stage])
    }
    if (done) throw new Error('Incomplete response')
  }
}
