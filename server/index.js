import { existsSync } from 'node:fs'
import { loadLocal } from './generate.js'
import { createApp } from './app.js'
if (!process.env.OPENAI_API_KEY && !existsSync('models/qwen.gguf')) {
  throw new Error('Run npm run setup:model or configure OPENAI_API_KEY in .env before starting.')
}
const port = Number(process.env.PORT || 3000)
createApp().listen(port, '0.0.0.0', () => console.log('Idea Machine listening on port', port))

if (!process.env.OPENAI_API_KEY)
  loadLocal().catch((error) => console.error('Local model failed to load', error.message))
