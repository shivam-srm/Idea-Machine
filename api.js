import { isNvidiaQwen } from './shared.js'

export const apiFormats = {
  auto: 'Auto-detect',
  chat: 'Chat Completions',
  responses: 'OpenAI Responses',
  anthropic: 'Anthropic Messages',
  gemini: 'Gemini generateContent',
  direct: 'Direct JSON draft',
}

export const authTypes = {
  auto: 'Automatic',
  bearer: 'Bearer token',
  'x-api-key': 'x-api-key',
  'api-key': 'api-key',
  'x-goog-api-key': 'x-goog-api-key',
}

export function detectFormat(endpoint, format = 'auto') {
  if (format !== 'auto') return format
  const url = URL.parse(endpoint)
  if (!url) return 'chat'
  const path = url.pathname.replace(/\/$/, '')
  if (path.endsWith('/responses')) return 'responses'
  if (
    path.endsWith('/messages') ||
    (url.hostname === 'api.anthropic.com' && ['', '/v1'].includes(path))
  )
    return 'anthropic'
  if (
    path.endsWith(':generateContent') ||
    (url.hostname === 'generativelanguage.googleapis.com' && !path.includes('/openai'))
  )
    return 'gemini'
  return 'chat'
}

export function needsModel(endpoint, format) {
  const kind = detectFormat(endpoint, format)
  return kind !== 'direct' && !(kind === 'gemini' && /:generateContent\/?$/.test(endpoint.trim()))
}

export function apiEndpoint(endpoint, format, model) {
  const url = new URL(endpoint)
  const path = url.pathname.replace(/\/$/, '')
  if (format === 'direct') return url.href
  if (format === 'gemini') {
    if (!path.endsWith(':generateContent')) {
      const base = (path || '/v1beta').replace(/\/models$/, '')
      url.pathname =
        base + '/models/' + encodeURIComponent(model.replace(/^models\//, '')) + ':generateContent'
    }
  } else if (!path || /\/v\d+(?:beta)?$/.test(path) || path.endsWith('/openai')) {
    const suffix = { chat: 'chat/completions', responses: 'responses', anthropic: 'messages' }[
      format
    ]
    url.pathname = (path || '/v1') + '/' + suffix
  }
  return url.href
}

function headersFor(format, auth, key) {
  const headers = { 'Content-Type': 'application/json', Accept: 'application/json' }
  if (format === 'anthropic') headers['anthropic-version'] = '2023-06-01'
  if (key) {
    if (!auth || auth === 'auto') {
      auth = { anthropic: 'x-api-key', gemini: 'x-goog-api-key' }[format] || 'bearer'
    }
    if (auth === 'bearer') headers.Authorization = 'Bearer ' + key
    else if (Object.hasOwn(authTypes, auth)) headers[auth] = key
  }
  return headers
}

function requestBody(format, model, input, messages, url) {
  if (format === 'direct') return input
  const [system, user] = messages
  if (format === 'anthropic')
    return { model, system: system.content, messages: [user], max_tokens: 1024 }
  if (format === 'gemini')
    return {
      systemInstruction: { parts: [{ text: system.content }] },
      contents: [{ role: 'user', parts: [{ text: user.content }] }],
      generationConfig: { responseMimeType: 'application/json' },
    }
  if (format === 'responses')
    return { model, instructions: system.content, input: user.content, store: false }
  return {
    model,
    messages,
    stream: false,
    max_tokens: 1024,
    response_format: { type: 'json_object' },
    ...(isNvidiaQwen(url, model) && { chat_template_kwargs: { enable_thinking: false } }),
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function statusError(status) {
  if (status === 401 || status === 403)
    return new ApiError(
      'API access denied (' +
        status +
        '). Check the model, key header and re-enter your key in API settings. Keys are cleared on reload.',
      status,
    )
  if (status === 429)
    return new ApiError(
      'The API reached a rate or quota limit (429). Check your usage or try again later.',
      status,
    )
  if (status === 404 || status === 405 || (status >= 300 && status < 400))
    return new ApiError(
      'API endpoint unavailable (' +
        status +
        '). Check the full endpoint URL and model ID. Redirects are disabled.',
      status,
    )
  if (status >= 500)
    return new ApiError(
      'The provider is unavailable (' + status + '). Please try again later.',
      status,
    )
  return new ApiError(
    'The API rejected the request (' + status + '). Check the endpoint, API format and model ID.',
    status,
  )
}

function readDraft(data, format) {
  if (data?.titles || data?.searchTitle || format === 'direct') return data
  const parts =
    data?.candidates?.[0]?.content?.parts ??
    data?.output?.find?.((item) => item.type === 'message')?.content ??
    data?.content
  let content = data?.choices?.[0]?.message?.content ?? data?.output_text ?? parts
  if (Array.isArray(content))
    content = content
      .filter((p) => p && !p.thought && typeof p.text === 'string')
      .map((p) => p.text)
      .join('')
  if (typeof content === 'object' && content) return content
  if (typeof content !== 'string' || !content.trim())
    throw new ApiError('The API response had no draft. Check the selected API format and model.')
  try {
    return JSON.parse(content.trim().replace(/^```(?:json)?\s*|\s*```$/gi, ''))
  } catch {
    throw new ApiError('The model returned invalid JSON. Choose a model that supports JSON output.')
  }
}

// Use the same request and output handling in the local relay and on static sites.
export async function callCustomApi(
  settings,
  key,
  input,
  messages,
  signal,
  fetchImpl = fetch,
  dispatcher,
) {
  const { endpoint, auth } = settings
  const model = settings.model?.trim() || ''
  const format = detectFormat(endpoint, settings.format)
  const url = apiEndpoint(endpoint, format, model)
  const headers = headersFor(format, auth, key)
  let body = requestBody(format, model, input, messages, url)
  for (let attempt = 0; ; attempt++) {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'error',
      signal,
      ...(dispatcher && { dispatcher }),
    })
    // Some chat endpoints reject JSON mode or optional token limits before generation.
    if (!attempt && format === 'chat' && [400, 422].includes(response.status)) {
      const details = await response.text()
      if (/response_format|max_tokens|json_object|chat_template_kwargs/i.test(details)) {
        body = { model, messages }
        continue
      }
      throw statusError(response.status)
    }
    if (!response.ok) {
      await response.body?.cancel()
      throw statusError(response.status)
    }
    let data
    try {
      data = await response.json()
    } catch (error) {
      if (signal.aborted) throw error
      throw new ApiError(
        'The API did not return JSON. Check that the URL is an API endpoint, not a web page.',
      )
    }
    return readDraft(data, format)
  }
}
