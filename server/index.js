import { existsSync } from 'node:fs'
import { loadLocal, generate } from './generate.js'
import { createApp } from './app.js'
import { getProvider } from './provider.js'

const provider = getProvider()
const hasLocal = existsSync('models/qwen.gguf')
const port = Number(process.env.PORT || 3000)
// Local generation shares a single inference context, including during fallback.
const run =
  provider || hasLocal
    ? (input, signal, progress) => generate(input, signal, progress, provider)
    : null
const server = createApp(run, { maxActive: hasLocal ? 1 : 4 }).listen(port, '0.0.0.0', (error) => {
  if (error) {
    console.error('Could not start Idea Machine on port', port, error.code)
    process.exitCode = 1
    return
  }
  const url = 'http://localhost:' + server.address().port
  console.log('Idea Machine listening at', url)
  if (!run) console.log('No server model configured. Set up a custom API at', url + '/#custom-api')
  if (hasLocal && !provider)
    loadLocal().catch((error) => console.error('Local model failed to load', error.message))
})
