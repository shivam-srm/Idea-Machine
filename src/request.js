import { requestBrowserIdeas } from './browser-api.js'

const messages = {
  start: 'Preparing your draft…',
  ideas: 'Generating your ideas…',
  titles: 'Exploring title ideas…',
  description: 'Writing the description…',
  hashtags: 'Choosing hashtags…',
}

export async function requestIdeas(input, signal, report, provider, apiKey) {
  if (provider?.mode && provider.mode !== 'server')
    return requestBrowserIdeas(provider, apiKey, input, signal, report)

  const deadline = AbortSignal.any([signal, AbortSignal.timeout(80000)])
  let response
  for (let attempt = 0; ; attempt++) {
    response = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
      body: JSON.stringify(input),
      signal: deadline,
    })
    if (response.status !== 429) break
    const rejection = await response.json()
    // A cancelled inference can still be releasing its context. Never retry a quota rejection.
    if (rejection.code !== 'busy' || attempt >= 3) return rejection
    report('Waiting for the generator…')
    await new Promise((resolve) => setTimeout(resolve, 1100))
    deadline.throwIfAborted()
  }
  if (!response.ok || !response.headers.get('Content-Type')?.includes('ndjson'))
    return response.json()
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
  let pending = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) throw new Error('Incomplete response')
    pending += value
    const lines = pending.split('\n')
    pending = lines.pop()
    for (const line of lines) {
      if (!line) continue
      const event = JSON.parse(line)
      if (event.error || event.draft) return event.draft ?? event
      if (messages[event.stage]) report(messages[event.stage])
    }
  }
}
