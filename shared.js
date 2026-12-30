export const tones = [
  'Catchy',
  'Cinematic',
  'Chill',
  'Emotional',
  'Funny',
  'Mysterious',
  'Professional',
]
export const formats = {
  Song: ['Auto', 'Music video', 'Lyric video', 'Audio only', 'Live performance', 'Cover', 'Remix'],
  Film: ['Auto', 'Short film', 'Trailer', 'Review', 'Analysis', 'Documentary', 'Behind the scenes'],
}
export const types = ['Song', 'Film']
export const limit = 300

export const nvidiaQwen = {
  endpoint: 'https://integrate.api.nvidia.com/v1/chat/completions',
  model: 'qwen/qwen4-35b-a3b',
}
export const nvidiaRoute = '/api/generate/nvidia-qwen'
export const customRoute = '/api/generate/custom'
export const isNvidiaQwen = (endpoint, model) =>
  endpoint === nvidiaQwen.endpoint && model === nvidiaQwen.model
