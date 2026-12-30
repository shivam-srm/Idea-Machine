import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { createApp } from '../server/app.js'
import { getProvider, runProvider } from '../server/provider.js'
import { generate, curate } from '../server/generate.js'
import { sample } from '../src/content.js'

const brief = sample.input
const draft = { titles: sample.titles, description: sample.description, hashtags: sample.hashtags }
async function listen(t, server) {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  return 'http://127.0.0.1:' + server.address().port
}

test('custom direct integration uses bearer auth and returns only curated fields', async (t) => {
  let received
  const upstream = await listen(
    t,
    createServer(async (req, res) => {
      let body = ''
      for await (const chunk of req) body += chunk
      received = {
        body: JSON.parse(body),
        method: req.method,
        auth: req.headers.authorization,
        path: req.url,
      }
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ ...draft, source: 'bad label', internal: 'hidden' }))
    }),
  )
  const provider = getProvider({
    AI_API_URL: upstream + '/draft',
    AI_API_FORMAT: 'direct',
    AI_API_KEY: 'fake-token',
  })
  const run = (input, signal, progress) => generate(input, signal, progress, provider)
  const app = await listen(t, createServer(createApp(run, { production: true, maxActive: 4 })))
  assert.equal((await fetch(app + '/api/health')).status, 200)
  const response = await fetch(app + '/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(brief),
  })
  assert.deepEqual(received, {
    body: brief,
    method: 'POST',
    auth: 'Bearer fake-token',
    path: '/draft',
  })
  assert.deepEqual(await response.json(), { ...draft, source: 'Custom API' })
})

test('chat mode sends prompts to a compatible service without forwarding other provider keys', async (t) => {
  let payload, auth
  const host = await listen(
    t,
    createServer(async (req, res) => {
      auth = req.headers.authorization
      let body = ''
      for await (const chunk of req) body += chunk
      payload = JSON.parse(body)
      res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(draft) } }] }))
    }),
  )
  const provider = getProvider({
    AI_API_URL: host + '/v1/chat/completions',
    AI_MODEL: 'custom-model',
    OPENAI_API_KEY: 'unrelated',
  })
  const answer = await generate(brief, undefined, undefined, provider)
  assert.equal(auth, undefined)
  assert.equal(payload.model, 'custom-model')
  assert.equal(payload.response_format.type, 'json_object')
  assert.ok(payload.messages[1].content.includes(brief.topic))
  assert.deepEqual(answer, { ...draft, source: 'Custom API' })
})

test('configuration rejects insecure and incomplete custom endpoints', () => {
  assert.equal(getProvider({}), null)
  for (const config of [
    { AI_API_KEY: 'do-not-leak' },
    { AI_API_URL: 'https://provider.invalid' },
    { AI_API_URL: 'https://user:pass@provider.invalid', AI_MODEL: 'm' },
    { AI_API_URL: 'http://remote.invalid', AI_API_FORMAT: 'direct' },
    { AI_API_URL: 'https://provider.invalid', AI_API_FORMAT: 'other' },
  ])
    assert.throws(() => getProvider(config))
})

test('redirects are never followed with custom credentials', async (t) => {
  let visits = 0
  const host = await listen(
    t,
    createServer((req, res) => {
      visits++
      res.writeHead(307, { Location: '/next' })
      res.end()
    }),
  )
  const provider = getProvider({
    AI_API_URL: host,
    AI_API_FORMAT: 'direct',
    AI_API_KEY: 'fake-token',
  })
  await assert.rejects(runProvider(provider, brief, [], {}, AbortSignal.timeout(1000)))
  assert.equal(visits, 1)
})

test('production server limits requests per client', async (t) => {
  const app = await listen(t, createServer(createApp(async () => draft, { production: true })))
  for (let i = 0; i < 11; i++) {
    const response = await fetch(app + '/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(brief),
    })
    assert.equal(response.status, i === 10 ? 429 : 200)
    await response.json()
  }
})

test('learned ranking favors specifics and variety over repetitive hype', () => {
  const titles = [
    'Night Train | Piano Solo',
    'Night Train Piano Solo!',
    'The Last Empty Seat',
    'Would You Take the Night Train?',
    'ULTIMATE VIRAL EXPERIENCE!!!',
  ]
  const chosen = curate(
    { ...draft, titles, hashtags: ['#viral', '#train', '#Piano', '#TrAiN', '#NightTrain', '#fyp'] },
    'A piano solo on a night train',
  )
  assert.equal(chosen.titles.length, 3)
  assert.ok(!chosen.titles.includes(titles[4]))
  assert.ok(chosen.titles.includes(titles[2]))
  assert.deepEqual(
    chosen.hashtags.map((t) => t.toLowerCase()),
    ['#train', '#piano', '#nighttrain'],
  )
  assert.throws(() =>
    curate({ ...draft, titles: ['What If!', 'what-if?', 'WHAT IF'] }, brief.topic),
  )
})
