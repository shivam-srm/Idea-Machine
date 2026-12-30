import test from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createApp } from '../server/app.js'
import { publicAddress } from '../server/custom.js'
import { customRoute } from '../shared.js'
import { sample } from '../src/content.js'
import { normalizeCustomProvider } from '../src/provider.js'

const { titles, description, hashtags } = sample
const draft = { titles, description, hashtags }
const content = JSON.stringify(draft)
const chat = { choices: [{ message: { content } }] }
const provider = { model: 'test-model', endpoint: 'https://provider.example/v1' }

async function setup(t, respond) {
  const post = globalThis.fetch
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({ url, ...options, payload: JSON.parse(options.body) })
    return respond(calls.length)
  })
  const server = createApp(null).listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  return {
    calls,
    send: (settings = provider, headers = {}) =>
      post(origin + customRoute, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: origin,
          Authorization: 'Bearer temp-test-key',
          ...headers,
        },
        body: JSON.stringify({ input: sample.input, provider: settings }),
      }),
  }
}

for (const [name, settings, expectedUrl, header, response, verify] of [
  [
    'OpenAI-compatible base URL',
    provider,
    'https://provider.example/v1/chat/completions',
    'Authorization',
    chat,
    (body) => assert.equal(body.model, provider.model),
  ],
  [
    'OpenAI Responses',
    { ...provider, endpoint: 'https://example.com/v1/responses' },
    'https://example.com/v1/responses',
    'Authorization',
    {
      output: [
        { type: 'reasoning' },
        { type: 'message', content: [{ type: 'output_text', text: content }] },
      ],
    },
    (body) => assert.ok(body.input.includes(sample.input.topic)),
  ],
  [
    'Anthropic Messages',
    { ...provider, endpoint: 'https://api.anthropic.com' },
    'https://api.anthropic.com/v1/messages',
    'x-api-key',
    { content: [{ type: 'text', text: content }] },
    (body) => assert.ok(body.system && body.messages[0].role === 'user'),
  ],
  [
    'Gemini model URL',
    { endpoint: 'https://example.com/v1beta/models/my-model:generateContent' },
    'https://example.com/v1beta/models/my-model:generateContent',
    'x-goog-api-key',
    {
      candidates: [{ content: { parts: [{ thought: true, text: 'ignored' }, { text: content }] } }],
    },
    (body) => assert.ok(body.contents[0].parts[0].text.includes(sample.input.topic)),
  ],
  [
    'Direct draft with a custom key header',
    { format: 'direct', auth: 'api-key', endpoint: 'https://example.com/draft' },
    'https://example.com/draft',
    'api-key',
    draft,
    (body) => assert.deepEqual(body, sample.input),
  ],
]) {
  test('local relay supports ' + name, async (t) => {
    const { calls, send } = await setup(t, () => Response.json(response))
    const reply = await send(settings)
    assert.deepEqual(await reply.json(), { ...draft, source: 'Custom API' })
    assert.equal(calls.length, 1)
    const [call] = calls
    assert.equal(call.url, expectedUrl)
    assert.equal(
      call.headers[header],
      (header === 'Authorization' ? 'Bearer ' : '') + 'temp-test-key',
    )
    if (header !== 'Authorization') assert.equal(call.headers.Authorization, undefined)
    assert.ok(!call.body.includes('temp-test-key'))
    assert.ok(call.dispatcher)
    assert.equal(call.redirect, 'error')
    verify(call.payload)
  })
}

test('retry only a rejected optional chat parameter, never an authentication failure', async (t) => {
  const { calls, send } = await setup(t, (attempt) => {
    if (attempt === 1) return new Response('Unsupported response_format', { status: 400 })
    if (attempt === 2) return Response.json(chat)
    return new Response('temp-test-key private', { status: 401 })
  })
  assert.equal((await send()).status, 200)
  assert.deepEqual(Object.keys(calls[1].payload), ['model', 'messages'])
  const text = await (await send()).text()
  assert.equal(calls.length, 3)
  assert.match(text, /access denied/)
  assert.doesNotMatch(text, /temp-test-key|private/)
})

test('relay rejects non-local callers and private destinations before sending a request', async (t) => {
  const { calls, send } = await setup(t, () => Response.json(chat))
  assert.equal((await send(provider, { Origin: 'https://other.example' })).status, 403)
  for (const endpoint of [
    'https://localhost',
    'https://127.0.0.1',
    'https://[::1]',
    'https://10.0.0.1',
    'http://example.com',
    'https://example.com/?token=secret',
    'https://name:pass@example.com',
  ]) {
    assert.equal((await send({ ...provider, endpoint })).status, 400)
  }
  for (const address of [
    '192.168.1.1',
    '127.0.0.1',
    '169.254.169.254',
    '::1',
    '::ffff:127.0.0.1',
    'fc00::2',
  ])
    assert.equal(publicAddress(address), false)
  assert.equal(publicAddress('1.1.1.1'), true)
  assert.equal(publicAddress('2606:4700:4700::1111'), true)
  assert.equal(calls.length, 0)
})

test('other NVIDIA catalog links select the corresponding model, preserving manual model choices', () => {
  const normalized = normalizeCustomProvider({
    endpoint: 'https://build.nvidia.com/vendor/name/apireference',
    model: '',
  })
  assert.deepEqual(normalized, {
    endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
    model: 'vendor/name',
  })
  assert.deepEqual(normalizeCustomProvider(normalized), normalized)
})
