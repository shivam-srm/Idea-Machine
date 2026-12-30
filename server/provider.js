import { apiFormats, authTypes, callCustomApi, detectFormat, needsModel } from '../api.js'
import { isNvidiaQwen } from '../shared.js'

// The deployment chooses the upstream for /api/generate. The local relay has its own settings.
export function getProvider(env = process.env) {
  const endpoint = env.AI_API_URL?.trim()
  if (!endpoint) {
    if (env.AI_API_KEY || env.AI_MODEL || env.AI_API_FORMAT || env.AI_API_AUTH)
      throw new Error('Set AI_API_URL when configuring a custom provider.')
    if (!env.OPENAI_API_KEY) return null
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      key: env.OPENAI_API_KEY,
      model: env.OPENAI_MODEL || 'gpt-4o-mini',
      format: 'openai',
      source: 'OpenAI',
    }
  }
  const url = URL.parse(endpoint)
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url?.hostname)
  if (
    !url ||
    (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
    url.username ||
    url.password ||
    url.hash
  )
    throw new Error(
      'AI_API_URL must be an HTTPS endpoint or local HTTP endpoint without embedded credentials or fragments.',
    )
  const format = detectFormat(endpoint, env.AI_API_FORMAT || 'auto')
  const auth = env.AI_API_AUTH || 'auto'
  if (!Object.hasOwn(apiFormats, format)) throw new Error('Unsupported AI_API_FORMAT.')
  if (!Object.hasOwn(authTypes, auth)) throw new Error('Unsupported AI_API_AUTH.')
  const model = env.AI_MODEL?.trim()
  if (needsModel(endpoint, format) && !model) throw new Error('Set AI_MODEL for this API format.')
  return { url: url.href, key: env.AI_API_KEY?.trim(), model, format, auth, source: 'Custom API' }
}

export async function runProvider(provider, input, messages, schema, signal) {
  const { key, model, format, url } = provider
  if (format !== 'openai') {
    const timeout = provider.dispatcher || isNvidiaQwen(url, model) ? 65000 : 30000
    return callCustomApi(
      { endpoint: url, model, format, auth: provider.auth },
      key,
      input,
      messages,
      AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
      fetch,
      provider.dispatcher,
    )
  }
  const body = {
    model,
    messages,
    max_completion_tokens: 700,
    store: false,
    response_format: {
      type: 'json_schema',
      json_schema: { name: 'ideas', strict: true, schema },
    },
  }
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(key ? { Authorization: 'Bearer ' + key } : {}),
    },
    body: JSON.stringify(body),
    redirect: 'error',
    signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]),
  })
  if (!response.ok) {
    await response.body?.cancel()
    throw Object.assign(new Error('Generation provider unavailable'), { status: response.status })
  }
  const data = await response.json()
  return JSON.parse(data.choices[0].message.content)
}
