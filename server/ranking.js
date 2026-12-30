// Original editorial preferences. Each row is [topic, preferred title, less useful title].
// These examples train a small pairwise ranker, separate from the generative model.
const comparisons = [
  [
    'a sunrise documentary about fishers',
    'The First Catch | Fishing Documentary',
    'Did You Find the Secret?',
  ],
  ['an acoustic song in the mountains', 'Mountain Echoes | Acoustic Song', 'Can You Feel It?'],
  ['a clay animation about a teapot', 'The Teapot That Walked Away', 'What Happens Next?'],
  ['a review of a courtroom drama', 'Courtroom Drama | Spoiler-Free Review', 'Why Did They Do It?'],
  [
    'piano music for a rainy morning',
    'Rain on the Windowsill | Morning Piano',
    'The Ultimate Music Experience',
  ],
  [
    'lost luggage at a train station',
    'Whose Suitcase Is It?',
    'You Won’t Believe What Happens Next!',
  ],
  [
    'a cat keeps the lighthouse running',
    'The Lighthouse Keeper Has Whiskers',
    'A Film About a Cat',
  ],
  ['a love song on a rooftop', 'We Met on the Rooftop', 'An Unforgettable Love Song Journey'],
  ['a short film about a bakery at dawn', 'Before the Bakery Opens | Short Film', 'A Short Film'],
  ['acoustic song about missing home', 'What Does Home Sound Like?', 'Home Home Home'],
  ['a gardener on the moon', 'The First Garden on the Moon', 'The First Car on Mars'],
  ['a blues song set in a motel', 'Room 12 | Motel Blues', 'THE BEST BLUES SONG EVER!!!'],
  [
    'a film review of a western',
    'Does This Western Still Hold Up?',
    'Western Film Review Western Movie Review',
  ],
  [
    'a pop duet about texting an ex',
    'I Almost Hit Send',
    'A Pop Duet About Texting an Ex That Will Make You Cry and Remember the Past Forever',
  ],
  ['a dancer in an empty theatre', 'An Audience of Empty Seats', 'Watch Now!!!'],
  ['a missing postcard in winter', 'The Postcard That Never Came', 'A Missing Letter'],
  ['a ballad about a voicemail', 'I Still Have Your Voicemail', 'The Greatest Ballad of All Time'],
  ['a film about a haunted lift', 'Would You Press Floor 13?', 'An Epic Cinematic Experience'],
  ['a jazz cover on trumpet', 'Jazz After Hours | Trumpet Cover', 'Trumpet'],
  [
    'a story about two brothers racing bikes',
    'Two Brothers, One Finish Line',
    'A Story About Two Brothers Racing Bikes in a Race on Bikes',
  ],
  ['a folk song about a ferry', 'The Last Ferry | Folk Song', 'VIRAL FOLK SONG'],
  [
    'recording music in a kitchen',
    'We Recorded This in Our Kitchen',
    'Behind the Scenes of Something Awesome',
  ],
]

const stop = new Set(
  'the a an in is this that it on of and by you i my to for how when we about from at with what'.split(
    ' ',
  ),
)
const words = (s) => s.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || []
const terms = (s) => new Set(words(s).filter((w) => !stop.has(w)))
const shared = (a, b) => [...a].filter((w) => b.has(w)).length
const hype =
  /\b(ultimate|epic|viral|unforgettable|best|greatest|awesome|experience|watch now|must see|won.t believe|journey)\b/i

function features(topic, title) {
  const all = words(title)
  const useful = terms(title)
  return [
    Math.min(2, shared(terms(topic), useful)) / 2,
    Number(hype.test(title)),
    Number(/[!?]{2,}|\b[A-Z]{5,}\b/.test(title)),
    Number(title.length > 65 || all.length < 3),
    Number(all.length > new Set(all).size),
    Number(/\?$/.test(title)),
    Number(/\b(I|we|you|your|my)\b/i.test(title)),
    Number(title.includes('|')),
  ]
}

const dot = (a, b) => a.reduce((total, v, i) => total + v * b[i], 0)
function train(rows) {
  const pairs = rows.map(([topic, preferred, other]) => {
    const negative = features(topic, other)
    return features(topic, preferred).map((v, i) => v - negative[i])
  })
  let weights = pairs[0].map(() => 0)
  // Gradient descent on regularized pairwise logistic loss.
  for (let step = 0; step < 140; step++) {
    const gradient = weights.map((w) => -0.045 * w)
    for (const pair of pairs) {
      const error = 1 / (1 + Math.exp(dot(weights, pair)))
      pair.forEach((v, i) => (gradient[i] += (v * error) / pairs.length))
    }
    weights = weights.map((w, i) => w + 0.35 * gradient[i])
  }
  return weights
}
const weights = train(comparisons)

export function rankTitles(topic, titles) {
  const remaining = titles.map((title) => ({
    title,
    score: dot(weights, features(topic, title)),
    words: terms(title),
  }))
  const selected = []
  while (selected.length < 3 && remaining.length) {
    const next = remaining.sort((a, b) => b.score - a.score).shift()
    selected.push(next.title)
    // Penalize shared phrases and repeated title structures after each pick.
    for (const candidate of remaining) {
      const overlap = shared(candidate.words, next.words)
      candidate.score -=
        (5 * overlap) / Math.max(1, new Set([...candidate.words, ...next.words]).size)
      if (candidate.title.endsWith('?') && next.title.endsWith('?')) candidate.score -= 1.2
      if (candidate.title.includes('|') && next.title.includes('|')) candidate.score -= 1.2
    }
  }
  return selected
}
