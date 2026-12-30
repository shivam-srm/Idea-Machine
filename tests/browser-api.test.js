import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import test from 'node:test'
import { requestBrowserIdeas } from '../src/browser-api.js'
import {
  providerStorageKey,
  saveProviderSettings,
  validateProviderSettings,
} from '../src/provider.js'
import { sample } from '../src/content.js'
import { requestIdeas } from '../src/request.js'

const draft = {
  titles: ['Night Train Home', 'Would You Leave Tonight?', 'Two Seats at Dawn'],
  description: 'A final train ride carries two friends toward a new start.',
  hashtags: ['#IndieMusic', '#LastTrain', '#Friendship'],
}

test('local OpenAI-compatible API receives the model request and returns curated fields', async (t) => {
  let received
  const server = createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    received = {
      authorization: req.headers.authorization,
      payload: JSON.parse(body),
    }
    res.setHeader('Content-Type', 'application/json')
    res.end(
      JSON.stringify({
        choices: [{ message: { content: JSON.stringify(draft) } }],
      }),
    )
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())

  const result = await requestBrowserIdeas(
    {
      mode: 'local',
      endpoint: `http://127.0.0.1:${server.address().port}/v1/chat/completions`,
      model: 'qwen2.5',
    },
    '',
    sample.input,
    AbortSignal.timeout(2000),
    () => {},
  )

  assert.equal(received.authorization, undefined)
  assert.equal(received.payload.model, 'qwen2.5')
  assert.equal(received.payload.response_format.type, 'json_object')
  assert.ok(received.payload.messages[1].content.includes(sample.input.topic))
  assert.deepEqual(result, { ...draft, source: 'Local API' })
})

test('custom API sends its bearer key directly', async () => {
  let auth
  const result = await requestBrowserIdeas(
    {
      mode: 'custom',
      endpoint: 'https://provider.example/v1/chat/completions',
      model: 'custom-model',
    },
    'test-secret',
    sample.input,
    AbortSignal.timeout(2000),
    () => {},
    async (_url, options) => {
      auth = options.headers.Authorization
      return Response.json({
        choices: [{ message: { content: JSON.stringify(draft) } }],
      })
    },
  )
  assert.equal(auth, 'Bearer test-secret')
  assert.equal(result.source, 'Custom API')
  assert.equal(result.titles.length, 3)
})

test('direct API draft responses are accepted without a Chat Completions wrapper', async () => {
  const result = await requestBrowserIdeas(
    {
      mode: 'local',
      endpoint: 'http://localhost:3000/api/generate',
      model: 'local',
    },
    '',
    sample.input,
    AbortSignal.timeout(2000),
    () => {},
    async () => Response.json(draft),
  )
  assert.deepEqual(result, { ...draft, source: 'Local API' })
})

test('provider validation and persistence never save an API key', () => {
  assert.match(
    validateProviderSettings({
      mode: 'custom',
      endpoint: 'http://provider.example/v1/chat/completions',
      model: 'model',
    }),
    /HTTPS/,
  )
  assert.match(
    validateProviderSettings({
      mode: 'local',
      endpoint: 'http://192.168.1.5:11434/v1/chat/completions',
      model: 'model',
    }),
    /localhost/,
  )
  assert.equal(
    validateProviderSettings({
      mode: 'local',
      endpoint: 'http://localhost:11434/v1/chat/completions',
      model: 'qwen2.5',
    }),
    '',
  )
  assert.equal(
    validateProviderSettings({
      mode: 'server',
      serverUrl: 'https://api.example.com',
    }),
    '',
  )
  assert.match(
    validateProviderSettings({
      mode: 'server',
      serverUrl: 'http://api.example.com',
    }),
    /HTTPS/,
  )

  let stored
  const storage = {
    setItem(key, value) {
      stored = { key, value }
    },
  }
  assert.equal(
    saveProviderSettings(
      {
        mode: 'custom',
        endpoint: 'https://provider.example/api',
        model: 'model',
        apiKey: 'secret',
      },
      storage,
    ),
    true,
  )
  assert.equal(stored.key, providerStorageKey)
  assert.equal(stored.value.includes('secret'), false)
  assert.deepEqual(JSON.parse(stored.value), {
    mode: 'custom',
    endpoint: 'https://provider.example/api',
    model: 'model',
  })
})

test('server mode targets the configured backend origin', async (t) => {
  let requestedUrl
  t.mock.method(globalThis, 'fetch', async (url) => {
    requestedUrl = url
    return Response.json(draft)
  })
  const result = await requestIdeas(
    sample.input,
    AbortSignal.timeout(2000),
    () => {},
    { mode: 'server', serverUrl: 'https://api.example.com' },
  )
  assert.equal(requestedUrl, 'https://api.example.com/api/generate')
  assert.deepEqual(result, draft)
})

test('invalid API drafts are rejected instead of displayed as generated ideas', async () => {
  await assert.rejects(
    requestBrowserIdeas(
      {
        mode: 'custom',
        endpoint: 'https://provider.example/v1/chat/completions',
        model: 'model',
      },
      '',
      sample.input,
      AbortSignal.timeout(2000),
      () => {},
      async () =>
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify({ ...draft, titles: ['Only one'] }),
              },
            },
          ],
        }),
    ),
    /missing three valid titles/,
  )
})
