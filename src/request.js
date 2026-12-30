const messages = {
  start: 'Preparing your draft…',
  ideas: 'Generating your ideas…',
  titles: 'Drafting three titles…',
  description: 'Writing the description…',
  hashtags: 'Choosing hashtags…',
}

export async function requestIdeas(input, signal, report) {
  const response = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/x-ndjson' },
    body: JSON.stringify(input),
    signal: AbortSignal.any([signal, AbortSignal.timeout(80000)]),
  })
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
