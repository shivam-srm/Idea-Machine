import { lookup } from 'node:dns'
import { isIP } from 'node:net'
import ipaddr from 'ipaddr.js'
import { Agent } from 'undici'
import { z } from 'zod'
import { ApiError, apiFormats, authTypes, detectFormat, needsModel } from '../api.js'
import { isNvidiaQwen, nvidiaQwen, nvidiaRoute } from '../shared.js'

const settings = z
  .object({
    endpoint: z.string().trim().min(1).max(2048),
    model: z.string().trim().max(256).default(''),
    format: z.enum(Object.keys(apiFormats)).default('auto'),
    auth: z.enum(Object.keys(authTypes)).default('auto'),
  })
  .strict()

export function publicAddress(address) {
  const ip = ipaddr.parse(address)
  return ip.range() === 'unicast' && (ip.kind() === 'ipv4' || ip.parts[0] >> 13 === 1)
}

// Check the actual addresses used by the socket. Never resolve again after validation.
function publicLookup(hostname, options, callback) {
  lookup(hostname, { all: true }, (error, records) => {
    if (error) return callback(error)
    if (!records.length || !records.every(({ address }) => publicAddress(address)))
      return callback(
        Object.assign(new Error('Public HTTPS endpoints only'), { code: 'PRIVATE_ADDRESS' }),
      )
    if (options.all) return callback(null, records)
    const record = records.find(({ family }) => !options.family || family === options.family)
    if (!record) return callback(new Error('No matching public address'))
    callback(null, record.address, record.family)
  })
}

const dispatcher = new Agent({ connect: { lookup: publicLookup }, maxResponseSize: 512 * 1024 })

export function customProvider(req) {
  if (
    !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(req.hostname) ||
    req.get('Origin') !== req.protocol + '://' + req.get('Host')
  )
    throw new ApiError('Open Idea Machine on localhost to use this route.', 403)

  const preset = req.route.path === nvidiaRoute
  const parsed = settings.safeParse(preset ? nvidiaQwen : req.body?.provider)
  if (!parsed.success) throw new ApiError('Check the API endpoint, model and format.', 400)
  const { endpoint, model, format, auth } = parsed.data
  const url = URL.parse(endpoint)
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash)
    throw new ApiError(
      'Use a public HTTPS endpoint without credentials, query parameters or fragments.',
      400,
    )
  const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '')
  if ((isIP(host) && !publicAddress(host)) || /(^|\.)(localhost|local|internal)$/i.test(host))
    throw new ApiError('Use a public HTTPS endpoint. Choose Local API for localhost.', 400)
  const protocol = detectFormat(endpoint, format)
  if (!model && needsModel(endpoint, protocol))
    throw new ApiError('Enter a model ID in API settings.', 400)
  const key = /^Bearer (\S+)$/i.exec(req.get('Authorization') || '')?.[1]
  if (req.get('Authorization') && !key) throw new ApiError('Check your API key.', 401)
  if (!key && isNvidiaQwen(url.href, model))
    throw new ApiError('Enter your NVIDIA API key in API settings.', 401)
  return { url: url.href, model, format: protocol, auth, key, dispatcher, source: 'Custom API' }
}

export function customFailure(error, nvidia = false) {
  if (nvidia && [401, 403].includes(error.status))
    return 'NVIDIA denied access. Check your API key and access to Qwen4-35B-A3B.'
  if (error instanceof ApiError) return error.message
  if (error.name === 'TimeoutError')
    return 'The provider took too long to respond. Try again later.'
  if (error.name === 'ZodError' || error.name === 'SyntaxError')
    return 'The API returned an incomplete draft. Check the format, three distinct titles, description and hashtags.'
  if (error.cause?.code === 'PRIVATE_ADDRESS')
    return 'This endpoint resolves to a private network. Use a public HTTPS endpoint or Local API for localhost.'
  if (['ENOTFOUND', 'EAI_AGAIN'].includes(error.cause?.code))
    return 'Could not find the API host. Check the domain name and internet connection.'
  if (/CERT|TLS/.test(error.cause?.code || ''))
    return 'The provider’s HTTPS certificate could not be verified. Check the endpoint.'
  return 'Could not connect to the provider. Check the full HTTPS endpoint and network connection.'
}
