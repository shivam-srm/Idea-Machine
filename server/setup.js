import { createHash } from 'node:crypto'
import { createWriteStream } from 'node:fs'
import { mkdir, rename, unlink } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { Readable } from 'node:stream'

const url =
  'https://huggingface.co/bartowski/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/Qwen2.5-1.5B-Instruct-Q4_K_M.gguf'
const digest = '1adf0b11065d8ad2e8123ea110d1ec956dab4ab038eab665614adba04b6c3370'
await mkdir('models', { recursive: true })
console.log('Downloading Qwen2.5 1.5B Instruct (986 MB)…')
const response = await fetch(url)
if (!response.ok) throw new Error('Download failed, HTTP ' + response.status)
const hash = createHash('sha256')
const file = 'models/qwen.gguf.part'
try {
  const stream = Readable.fromWeb(response.body)
  stream.on('data', (buffer) => hash.update(buffer))
  await pipeline(stream, createWriteStream(file))
  if (hash.digest('hex') !== digest) throw new Error('Unexpected model checksum')
  await rename(file, 'models/qwen.gguf')
  console.log('Local model verified and ready.')
} finally {
  await unlink(file).catch(() => {})
}
