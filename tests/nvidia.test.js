import assert from 'node:assert/strict'
import { once } from 'node:events'
import test from 'node:test'
import { createApp } from '../server/app.js'
import { nvidiaQwen, nvidiaRoute } from '../shared.js'
import { sample } from '../src/content.js'
import { readProviderSettings } from '../src/provider.js'

const catalog = 'https://build.nvidia.com/qwen/qwen4-35b-a3b'

test('existing NVIDIA catalog settings load with the chat endpoint and full model ID', () => {
  const settings = readProviderSettings({
    getItem: () => JSON.stringify({ mode: 'custom', endpoint: catalog, model: 'gpt-4o-mini' }),
  })
  assert.deepEqual(settings, { mode: 'custom', serverUrl: '', ...nvidiaQwen })
})

async function setup(t, upstream) {
  const post = globalThis.fetch
  t.mock.method(globalThis, 'fetch', upstream)
  const server = createApp(null, { corsOrigin: 'https://other.example' }).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  return (headers = {}, input = sample.input) =>
    post(origin + nvidiaRoute, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Origin: origin,
        Authorization: 'Bearer test-only',
        ...headers,
      },
      body: JSON.stringify(input),
    })
}

test('the local NVIDIA route sends the key only to the fixed endpoint and returns a curated draft', async (t) => {
  let captured
  const post = await setup(t, async (url, options) => {
    captured = { url, options }
    return Response.json({ choices: [{ message: { content: JSON.stringify(sample) } }] })
  })
  const response = await post()
  assert.equal(response.status, 200)
  assert.equal(captured.url, 'https://integrate.api.nvidia.com/v1/chat/completions')
  assert.equal(captured.options.redirect, 'error')
  assert.equal(captured.options.headers.Authorization, 'Bearer test-only')
  assert.ok(!captured.options.body.includes('test-only'))
  const payload = JSON.parse(captured.options.body)
  assert.equal(payload.model, 'qwen/qwen4-35b-a3b')
  assert.equal(payload.stream, false)
  assert.equal(payload.chat_template_kwargs.enable_thinking, false)
  assert.equal(payload.response_format.type, 'json_object')
  assert.ok(payload.messages[1].content.includes(sample.input.topic))
  const { titles, description, hashtags } = sample
  assert.deepEqual(await response.json(), { titles, description, hashtags, source: 'Custom API' })
})

test('the NVIDIA route rejects other origins, missing keys and client URLs before generation', async (t) => {
  let calls = 0
  const post = await setup(t, async () => {
    calls++
  })
  assert.equal((await post({ Origin: 'https://other.example' })).status, 403)
  assert.equal((await post({ Authorization: '' })).status, 401)
  assert.equal((await post({}, { ...sample.input, url: catalog })).status, 400)
  assert.equal(calls, 0)
})

test('NVIDIA authorization errors never expose the upstream response or key', async (t) => {
  const post = await setup(t, async () => new Response('test-only private', { status: 401 }))
  const response = await post({ Accept: 'application/x-ndjson' })
  const content = await response.text()
  assert.match(content, /NVIDIA denied access/)
  assert.doesNotMatch(content, /test-only|private/)
})
