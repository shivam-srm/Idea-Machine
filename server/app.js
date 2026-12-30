import { rateLimit } from 'express-rate-limit'
import express from 'express'
import { generate, generateHosted, brief } from './generate.js'
import { customRoute, nvidiaRoute } from '../shared.js'
import { ApiError } from '../api.js'
import { customFailure, customProvider } from './custom.js'

export function createApp(
  run = generate,
  {
    maxActive = 1,
    production = process.env.NODE_ENV === 'production',
    corsOrigin = process.env.CORS_ORIGIN,
  } = {},
) {
  const app = express()
  app.disable('x-powered-by')
  let allowedOrigin = ''
  if (corsOrigin) {
    const url = URL.parse(corsOrigin)
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url?.hostname)
    if (
      !url ||
      url.origin !== corsOrigin ||
      (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
    )
      throw new Error('CORS_ORIGIN must be an HTTPS origin or localhost HTTP origin.')
    allowedOrigin = url.origin
  }
  app.use((req, res, next) => {
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; connect-src 'self' https: http://localhost:* http://127.0.0.1:*; img-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'",
    )
    next()
  })
  if (allowedOrigin) {
    app.use('/api', (req, res, next) => {
      const origin = req.get('Origin')
      if (origin === req.protocol + '://' + req.get('Host')) return next()
      if (origin && origin !== allowedOrigin)
        return res.status(403).json({ error: 'Origin not allowed.' })
      if (origin) {
        res.set('Access-Control-Allow-Origin', allowedOrigin)
        res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        res.set('Access-Control-Allow-Headers', 'Accept, Content-Type')
        res.vary('Origin')
      }
      if (req.method === 'OPTIONS' && origin === allowedOrigin) return res.sendStatus(204)
      next()
    })
  }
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
  app.post('/api/generate', (req, res) => handleGeneration(req, res, run))
  function handleCustom(req, res) {
    let provider
    try {
      provider = customProvider(req)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      return res.status(error.status).json({ error: error.message })
    }
    return handleGeneration(req, res, (input, signal, progress) =>
      generateHosted(input, signal, progress, provider),
    )
  }
  app.post(customRoute, handleCustom)
  app.post(nvidiaRoute, handleCustom)
  async function handleGeneration(req, res, generateDraft) {
    res.set('Cache-Control', 'no-store')
    const input = brief.safeParse(req.route.path === customRoute ? req.body?.input : req.body)
    if (!input.success)
      return res
        .status(400)
        .json({ error: 'Check your topic, tone and video format, then try again.' })
    if (!generateDraft)
      return res.status(503).json({
        code: 'no_provider',
        error:
          'No model is configured on this server. Open API settings and choose Custom API or Local API.',
      })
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
      const draft = await generateDraft(input.data, signal, progress)
      if (streaming) res.end(JSON.stringify({ draft }) + '\n')
      else res.json(draft)
    } catch (error) {
      console.warn('Generation failed', error.name)
      if (res.destroyed) return
      const failure = {
        error:
          req.route.path !== '/api/generate'
            ? customFailure(error, req.route.path === nvidiaRoute)
            : 'Couldn’t generate a complete draft. Try again or simplify the topic.',
      }
      if (streaming) res.end(JSON.stringify(failure) + '\n')
      else res.status(503).json(failure)
    } finally {
      active--
    }
  }
  app.use(express.static('dist'))
  app.use((err, req, res, next) =>
    res.status(err.status || 500).json({ error: 'Invalid request.' }),
  )
  return app
}
