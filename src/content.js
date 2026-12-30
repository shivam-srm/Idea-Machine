export const sample = {
  id: 'sample',
  source: 'Example',
  input: {
    type: 'Song',
    topic: 'A dreamy synthwave track about driving through Tokyo at midnight',
    tone: 'Catchy',
    format: 'Auto',
  },
  titles: [
    'Midnight in Tokyo | A Synthwave Night Drive',
    'Neon Dreams — Driving Through Tokyo at Midnight',
    'What Tokyo Sounds Like After Midnight',
  ],
  description:
    'Cruise through neon-lit Tokyo with dreamy synths and a steady retro beat. This synthwave track is your soundtrack for late-night drives, empty highways, and city lights.',
  hashtags: ['#Synthwave', '#Tokyo', '#NightDrive', '#RetroWave', '#NeonLights'],
}

export const suggestions = {
  Song: [
    'An acoustic duet about two friends leaving home on the last train',
    'A lo-fi piano beat for studying while it rains outside',
    'A Punjabi hip-hop anthem about growing up in a small town',
    'An indie pop song about meeting someone at a summer festival',
    'A jazz ballad set in an empty café just before sunrise',
  ],
  Film: [
    'A short sci-fi film about an astronaut who finds a garden on Mars',
    'A thriller about a night bus driver who gets a letter from her future self',
    'A spoiler-free film review of Interstellar focused on time and family',
    'An animated short about a robot caring for the last tree on Earth',
    'A documentary about the street food vendors of Mumbai at dawn',
  ],
}

export const storageKey = 'idea-machine-v1'

export function readLibrary() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey))
    if (Array.isArray(data))
      return data.filter(
        (d) => d?.input?.topic && Array.isArray(d.titles) && Array.isArray(d.hashtags),
      )
  } catch {
    /* Storage may be disabled in a private browser. */
  }
  return []
}

export function fullText(draft) {
  return [draft.titles.join('\n'), draft.description, draft.hashtags.join(' ')].join('\n\n')
}
