import { rateLimit } from 'express-rate-limit'
import express from 'express'
import { generate, brief } from './generate.js'

export function createApp(
  run = generate,
  { maxActive = 1, production = process.env.NODE_ENV === 'production' } = {},
) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'",
    )
    next()
  })
  app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))
  if (production) {
    const hops = Number(process.env.TRUST_PROXY_HOPS || 0)
    if (!Number.isSafeInteger(hops) || hops < 0) throw new Error('Invalid TRUST_PROXY_HOPS')
    if (hops) app.set('trust proxy', hops)
    app.use(
      '/api/generate',
      rateLimit({
        windowMs: 60000,
        limit: 10,
        standardHeaders: 'draft-8',
        legacyHeaders: false,
        message: { error: 'You’ve reached the request limit. Please wait a minute and try again.' },
      }),
    )
  }
  app.use(express.json({ limit: '6kb' }))
  let active = 0
  app.post('/api/generate', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const input = brief.safeParse(req.body)
    if (!input.success)
      return res
        .status(400)
        .json({ error: 'Check your topic, tone and video format, then try again.' })
    if (active >= maxActive)
      return res
        .status(429)
        .json({ code: 'busy', error: 'The generator is busy. Please try again in a few seconds.' })
    const streaming = req.get('Accept') === 'application/x-ndjson'
    const progress = (stage) => {
      if (streaming && !res.destroyed) res.write(JSON.stringify({ stage }) + '\n')
    }
    if (streaming) {
      res.type('application/x-ndjson')
      res.set('X-Accel-Buffering', 'no')
      progress('start')
    }
    active++
    const controller = new AbortController()
    res.on('close', () => controller.abort())
    try {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(75000)])
      const draft = await run(input.data, signal, progress)
      if (streaming) res.end(JSON.stringify({ draft }) + '\n')
      else res.json(draft)
    } catch (error) {
      console.warn('Generation failed', error.name)
      if (res.destroyed) return
      const failure = {
        error: 'Couldn’t generate a complete draft. Try again or simplify the topic.',
      }
      if (streaming) res.end(JSON.stringify(failure) + '\n')
      else res.status(503).json(failure)
    } finally {
      active--
    }
  })
  app.use(express.static('dist'))
  app.use((err, req, res, next) =>
    res.status(err.status || 500).json({ error: 'Invalid request.' }),
  )
  return app
}
