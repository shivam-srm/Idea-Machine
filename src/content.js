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
    'I Missed My Exit on Purpose',
    'What Tokyo Sounds Like After Midnight',
  ],
  description:
    'You know that feeling when you’re almost home, but the song’s too good to stop? I made this synthwave track for one more lap around Tokyo after midnight.',
  hashtags: ['#Synthwave', '#Tokyo', '#NightDrive', '#RetroWave', '#NeonLights'],
}

export const filmSample = {
  id: 'film-sample',
  source: 'Example',
  input: {
    type: 'Film',
    topic: 'A short film about a night bus driver who gets a letter from her future self',
    tone: 'Catchy',
    format: 'Auto',
  },
  titles: [
    'The Last Route | A Time Travel Short Film',
    'Would You Open a Letter From Your Future Self?',
    'The Handwriting Was Hers',
  ],
  description:
    'A night bus driver opens a letter in her own handwriting. The date at the top is ten years from now. What would you want to know?',
  hashtags: ['#ShortFilm', '#TimeTravel', '#NightBus', '#SciFiShort', '#Mystery'],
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
