import express from 'express'
import { generate, brief } from './generate.js'

export function createApp(run = generate) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req, res, next) => {
    res.set(
      'Content-Security-Policy',
      "default-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'",
    )
    next()
  })
  app.use(express.json({ limit: '6kb' }))
  let busy = false
  app.post('/api/generate', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    const input = brief.safeParse(req.body)
    if (!input.success)
      return res
        .status(400)
        .json({ error: 'Check your topic, tone and video format, then try again.' })
    if (busy)
      return res
        .status(429)
        .json({ error: 'The generator is busy. Please try again in a few seconds.' })
    const streaming = req.get('Accept') === 'application/x-ndjson'
    const progress = (stage) => {
      if (streaming && !res.destroyed) res.write(JSON.stringify({ stage }) + '\n')
    }
    if (streaming) {
      res.type('application/x-ndjson')
      res.set('X-Accel-Buffering', 'no')
      progress('start')
    }
    busy = true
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
      busy = false
    }
  })
  app.use(express.static('dist'))
  app.use((err, req, res, next) =>
    res.status(err.status || 500).json({ error: 'Invalid request.' }),
  )
  return app
}
