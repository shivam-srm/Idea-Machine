// The deployment chooses the upstream. Request bodies never supply URLs or credentials.
export function getProvider(env = process.env) {
  const endpoint = env.AI_API_URL?.trim()
  if (!endpoint) {
    if (env.AI_API_KEY || env.AI_MODEL || env.AI_API_FORMAT)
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
  const format = env.AI_API_FORMAT || 'chat'
  if (!['direct', 'chat'].includes(format)) throw new Error('AI_API_FORMAT must be chat or direct.')
  const model = env.AI_MODEL?.trim()
  if (format === 'chat' && !model) throw new Error('Set AI_MODEL for chat APIs.')
  return { url: url.href, key: env.AI_API_KEY?.trim(), model, format, source: 'Custom API' }
}

export async function runProvider(provider, input, messages, schema, signal) {
  const { key, model, format, url } = provider
  let body = input
  if (format === 'chat') {
    body = { model, messages, max_tokens: 700, response_format: { type: 'json_object' } }
  } else if (format === 'openai') {
    body = {
      model,
      messages,
      max_completion_tokens: 700,
      store: false,
      response_format: {
        type: 'json_schema',
        json_schema: { name: 'ideas', strict: true, schema },
      },
    }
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
    throw new Error('Generation provider unavailable')
  }
  const data = await response.json()
  if (format === 'direct') return data
  return JSON.parse(data.choices[0].message.content)
}
