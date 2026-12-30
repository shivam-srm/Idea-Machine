import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { brief, result, generate } from '../server/generate.js'
import { createApp } from '../server/app.js'
import { sample } from '../src/content.js'

const good = sample.input
const output = result.parse(sample)

test('brief validation accepts Unicode and rejects malformed requests', () => {
  assert.ok(brief.safeParse({ ...good, topic: '雨の東京' }).success)
  for (const topic of ['', '   ', '!!', 'a'.repeat(301), null])
    assert.equal(brief.safeParse({ ...good, topic }).success, false)
  for (const patch of [{ type: 'News' }, { format: 'Trailer' }, { tone: '???' }, { key: 'secret' }])
    assert.ok(!brief.safeParse({ ...good, ...patch }).success)
})

test('cleans output, deduplicates tags and enforces title and description limits', () => {
  const cleaned = result.parse({
    ...output,
    hashtags: ['#Lo fi', '#LOFI', 'rain!', '#東京'],
    description: '**Hello** <Tokyo> world!',
  })
  assert.deepEqual(cleaned.hashtags, ['#Lofi', '#rain', '#東京'])
  assert.equal(cleaned.description, 'Hello Tokyo world!')
  for (const patch of [
    { titles: ['this', 'THIS', 'Other'] },
    { titles: ['one', 'two', 'x'.repeat(101)] },
    { description: 'x'.repeat(4201) },
    { hashtags: ['#single'] },
  ]) {
    assert.ok(!result.safeParse({ ...output, ...patch }).success)
  }
})

test('hosted API uses server-side authentication and strict structured JSON', async (t) => {
  const old = process.env.OPENAI_API_KEY
  process.env.OPENAI_API_KEY = 'test-key'
  t.after(() => {
    if (old === undefined) delete process.env.OPENAI_API_KEY
    else process.env.OPENAI_API_KEY = old
  })
  let captured
  t.mock.method(globalThis, 'fetch', async (url, req) => {
    captured = { url, req }
    return Response.json({ choices: [{ message: { content: JSON.stringify(output) } }] })
  })
  const data = await generate(good)
  assert.equal(captured.url, 'https://api.openai.com/v1/chat/completions')
  assert.equal(captured.req.headers.Authorization, 'Bearer test-key')
  assert.ok(JSON.parse(captured.req.body).response_format.json_schema.strict)
  assert.deepEqual(data, { ...output, source: 'OpenAI' })
})

async function serve(t, run) {
  const server = createApp(run).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return (body, accept = 'application/json') =>
    fetch('http://127.0.0.1:' + server.address().port + '/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: accept },
      body: JSON.stringify(body),
    })
}

test('API rejects invalid input before calling model and streams progress on request', async (t) => {
  let calls = 0
  const post = await serve(t, async (input, signal, progress) => {
    calls++
    progress('titles')
    return output
  })
  assert.equal((await post({})).status, 400)
  assert.equal(calls, 0)
  assert.deepEqual(await (await post(good)).json(), output)
  const stream = await (await post(good, 'application/x-ndjson')).text()
  assert.deepEqual(
    stream
      .trim()
      .split('\n')
      .map((s) => JSON.parse(s)),
    [{ stage: 'start' }, { stage: 'titles' }, { draft: output }],
  )
})

test('browser-only mode gives setup guidance without attempting inference', async (t) => {
  const post = await serve(t, null)
  const response = await post(good, 'application/x-ndjson')
  assert.equal(response.status, 503)
  const guidance = await response.json()
  assert.equal(guidance.code, 'no_provider')
  assert.match(guidance.error, /API settings.*Custom API/)
})

test('configured Pages origin can call the API and other origins are denied', async (t) => {
  const server = createApp(
    async () => output,
    { production: false, corsOrigin: 'https://shivam-srm.github.io' },
  ).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const preflight = await fetch(url + '/api/generate', {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://shivam-srm.github.io',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'accept,content-type',
    },
  })
  assert.equal(preflight.status, 204)
  assert.equal(
    preflight.headers.get('Access-Control-Allow-Origin'),
    'https://shivam-srm.github.io',
  )
  const sameOrigin = await fetch(url + '/api/generate', {
    method: 'POST',
    headers: { Origin: url, 'Content-Type': 'application/json' },
    body: JSON.stringify(good),
  })
  assert.equal(sameOrigin.status, 200)
  const denied = await fetch(url + '/api/health', {
    headers: { Origin: 'https://other.example' },
  })
  assert.equal(denied.status, 403)
})

test('single-flight generation, error privacy and recovery', async (t) => {
  const started = Promise.withResolvers(),
    finish = Promise.withResolvers()
  const post = await serve(t, async () => {
    if (!started.done) {
      started.done = true
      started.resolve()
      await finish.promise
      throw Error('provider-private-detail')
    }
    return output
  })
  const first = post(good)
  await started.promise
  assert.equal((await post(good)).status, 429)
  finish.resolve()
  const response = await first
  assert.equal(response.status, 503)
  assert.ok(!(await response.text()).includes('private-detail'))
  assert.equal((await post(good)).status, 200)
})
