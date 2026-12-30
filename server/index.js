import { existsSync } from 'node:fs'
import { loadLocal, generate } from './generate.js'
import { createApp } from './app.js'
import { getProvider } from './provider.js'

const provider = getProvider()
const hasLocal = existsSync('models/qwen.gguf')
if (!provider && !hasLocal) {
  throw new Error(
    'Run npm run setup:model or configure AI_API_URL or OPENAI_API_KEY before starting.',
  )
}
const port = Number(process.env.PORT || 3000)
// Local generation shares a single inference context, including during fallback.
const run = (input, signal, progress) => generate(input, signal, progress, provider)
createApp(run, { maxActive: hasLocal ? 1 : 4 }).listen(port, '0.0.0.0', () =>
  console.log('Idea Machine listening on port', port),
)

if (!provider)
  loadLocal().catch((error) => console.error('Local model failed to load', error.message))
