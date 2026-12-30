import { rankTitles } from './ranking.js'
import { instructions, messages, titleKeys } from './writing.js'
import { getProvider, runProvider } from './provider.js'
import { z } from 'zod'
import { resolve } from 'node:path'
import { existsSync } from 'node:fs'
import { types, tones, formats, limit } from '../shared.js'

export const brief = z
  .object({
    type: z.enum(types),
    topic: z
      .string()
      .trim()
      .min(1)
      .max(limit)
      .regex(/[\p{L}\p{N}]/u),
    tone: z.enum(tones),
    format: z.string(),
  })
  .strict()
  .refine((input) => formats[input.type]?.includes(input.format))

const schema = {
  type: 'object',
  properties: {
    ...Object.fromEntries(titleKeys.map((key) => [key, { type: 'string' }])),
    description: { type: 'string' },
    hashtags: { type: 'array', items: { type: 'string' }, minItems: 5, maxItems: 5 },
  },
  required: [...titleKeys, 'description', 'hashtags'],
  additionalProperties: false,
}

const clean = (s) => s.replace(/\*\*/g, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim()
const unique = (list) => new Set(list.map((item) => item.toLowerCase())).size === list.length
export const result = z.object({
  titles: z
    .array(z.string().transform(clean).pipe(z.string().min(2).max(100)))
    .length(3)
    .refine(unique),
  description: z.string().transform(clean).pipe(z.string().min(12).max(4200)),
  hashtags: z
    .array(z.string())
    .transform((tags) => {
      const distinct = new Map()
      const phrases = new Set()
      for (const raw of tags) {
        const tag = raw.replace(/[^\p{L}\p{M}\p{N}_]/gu, '')
        const phrase = tag
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .toLowerCase()
          .split(' ')
          .sort()
          .join(' ')
        if (phrases.has(phrase)) continue
        phrases.add(phrase)
        if (
          tag &&
          tag.length <= 60 &&
          !/^(viral|fyp|trending|subscribe|likeandshare|explorepage|mustwatch|yt)$/i.test(tag)
        )
          distinct.set(tag.toLowerCase(), '#' + tag)
      }
      return [...distinct.values()].slice(0, 5)
    })
    .pipe(z.array(z.string()).min(3)),
})

// Keep the API response stable for direct APIs that already return three titles.
export function curate(draft, topic) {
  const raw = draft?.titles ?? titleKeys.map((key) => draft?.[key])
  const candidates = z.array(z.string()).min(3).max(10).parse(raw)
  const distinct = new Map()
  for (const value of candidates) {
    const title = clean(value)
    const normalized = title.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '')
    if (normalized && title.length >= 2 && title.length <= 100 && !distinct.has(normalized))
      distinct.set(normalized, title)
  }
  const titles = [...distinct.values()]
  return result.parse({ ...draft, titles: titles.length > 3 ? rankTitles(topic, titles) : titles })
}

const modelPath = resolve('models/qwen.gguf')
let engine
async function load() {
  const { getLlama, LlamaChatSession } = await import('node-llama-cpp')
  const llama = await getLlama({ gpu: false, build: 'never' })
  const model = await llama.loadModel({ modelPath })
  const context = await model.createContext({ contextSize: 2048, threads: 2 })
  const grammar = await llama.createGrammarForJsonSchema(schema)
  const session = new LlamaChatSession({
    contextSequence: context.getSequence(),
    systemPrompt: instructions,
  })
  await session.preloadPrompt('')
  return { grammar, session }
}

export async function loadLocal() {
  if (!existsSync(modelPath)) throw new Error('Missing model')
  engine ??= load().catch((e) => {
    engine = undefined
    throw e
  })
  return engine
}

async function local(prompt, signal, progress) {
  // Let a cancelled request release its slot even during cold model startup.
  signal.throwIfAborted()
  const waiting = Promise.withResolvers()
  const onAbort = () => waiting.reject(signal.reason)
  signal.addEventListener('abort', onAbort, { once: true })
  const { grammar, session } = await Promise.race([loadLocal(), waiting.promise]).finally(() =>
    signal.removeEventListener('abort', onAbort),
  )
  signal.throwIfAborted()
  let partial = '',
    stage = 'titles'
  progress(stage)
  function onTextChunk(chunk) {
    partial += chunk
    const next = partial.includes('"hashtags"')
      ? 'hashtags'
      : partial.includes('"description"')
        ? 'description'
        : 'titles'
    if (stage !== next) {
      stage = next
      progress(stage)
    }
  }
  try {
    const answer = await session.prompt(prompt[1].content, {
      grammar,
      temperature: 0.78,
      topP: 0.9,
      maxTokens: 350,
      signal,
      onTextChunk,
    })
    return JSON.parse(answer)
  } finally {
    session.resetChatHistory()
  }
}

// A user-supplied key is scoped to a single hosted request, without local fallback.
export async function generateHosted(input, signal, progress, provider) {
  progress('ideas')
  const draft = await runProvider(provider, input, messages(input), schema, signal)
  return { ...curate(draft, input.topic), source: provider.source }
}

export async function generate(
  input,
  signal = AbortSignal.timeout(75000),
  progress = () => {},
  provider = getProvider(),
) {
  if (provider) {
    try {
      return await generateHosted(input, signal, progress, provider)
    } catch (e) {
      if (signal.aborted || !existsSync(modelPath)) throw e
    }
  }
  const prompt = messages(input)
  for (let attempt = 0; ; attempt++) {
    try {
      return { ...curate(await local(prompt, signal, progress), input.topic), source: 'Local AI' }
    } catch (e) {
      if (signal.aborted || attempt || !(e instanceof z.ZodError || e instanceof SyntaxError))
        throw e
    }
  }
}
