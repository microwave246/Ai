import type { Question } from './types'

export interface Category {
  id: number
  name: string
  emoji: string
  hue: number
  /** Matching category on The Trivia API, used as a fallback source. */
  alt?: string
}

// Category ids are Open Trivia DB's (https://opentdb.com).
export const CATEGORIES: Category[] = [
  { id: 0, name: 'Mix of Everything', emoji: '🎲', hue: 265 },
  { id: 9, name: 'General Knowledge', emoji: '🧠', hue: 280, alt: 'general_knowledge' },
  { id: 17, name: 'Science & Nature', emoji: '🔬', hue: 160, alt: 'science' },
  { id: 22, name: 'Geography', emoji: '🌍', hue: 190, alt: 'geography' },
  { id: 23, name: 'History', emoji: '🏛️', hue: 30, alt: 'history' },
  { id: 11, name: 'Film', emoji: '🎬', hue: 350, alt: 'film_and_tv' },
  { id: 12, name: 'Music', emoji: '🎧', hue: 320, alt: 'music' },
  { id: 14, name: 'Television', emoji: '📺', hue: 210, alt: 'film_and_tv' },
  { id: 15, name: 'Video Games', emoji: '🎮', hue: 250 },
  { id: 21, name: 'Sports', emoji: '🏆', hue: 45, alt: 'sport_and_leisure' },
  { id: 27, name: 'Animals', emoji: '🦊', hue: 20 },
  { id: 18, name: 'Computers', emoji: '💻', hue: 200 },
  { id: 19, name: 'Mathematics', emoji: '➗', hue: 230 },
  { id: 10, name: 'Books', emoji: '📚', hue: 15, alt: 'arts_and_literature' },
  { id: 25, name: 'Art', emoji: '🎨', hue: 300, alt: 'arts_and_literature' },
  { id: 20, name: 'Mythology', emoji: '⚡', hue: 50 },
  { id: 31, name: 'Anime & Manga', emoji: '🍥', hue: 335 },
  { id: 32, name: 'Cartoons', emoji: '🐭', hue: 100 },
  { id: 28, name: 'Vehicles', emoji: '🏎️', hue: 0 },
  { id: 26, name: 'Celebrities', emoji: '⭐', hue: 40 },
  { id: 16, name: 'Board Games', emoji: '♟️', hue: 140 },
  { id: 29, name: 'Comics', emoji: '💥', hue: 10 },
  { id: 30, name: 'Gadgets', emoji: '📱', hue: 180 },
]

export const categoryById = (id: number) => CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0]

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function build(text: string, correct: string, wrong: string[], category: string, difficulty: string): Question {
  const answers = shuffle([correct, ...wrong])
  return { text, answers, correct: answers.indexOf(correct), category, difficulty }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

interface OtdbResult {
  category: string
  difficulty: string
  question: string
  correct_answer: string
  incorrect_answers: string[]
}

// Open Trivia DB's "medium" questions are often obscure, so ask for "easy"
// (roughly pub-quiz level) and only top up with medium if a topic runs short.
async function fromOpenTdb(category: number, amount: number): Promise<Question[]> {
  const attempt = async (difficulty: 'medium' | 'easy'): Promise<{ code: number; results: OtdbResult[] }> => {
    const p = new URLSearchParams({ amount: String(amount), type: 'multiple', encode: 'url3986', difficulty })
    if (category) p.set('category', String(category))
    const res = await fetch(`https://opentdb.com/api.php?${p}`)
    if (!res.ok) throw new Error(`OpenTDB HTTP ${res.status}`)
    const json = (await res.json()) as { response_code: number; results: OtdbResult[] }
    return { code: json.response_code, results: json.results ?? [] }
  }

  let r = await attempt('easy')
  if (r.code === 5) {
    // Rate limited (1 request / 5s per IP) — wait it out once.
    await sleep(5200)
    r = await attempt('easy')
  }
  if (r.code === 1) {
    // Not enough easy questions in this topic — use medium ones.
    await sleep(5200)
    r = await attempt('medium')
  }
  if (r.code !== 0 || r.results.length === 0) throw new Error(`OpenTDB code ${r.code}`)

  const d = decodeURIComponent
  return r.results.map((q) =>
    build(d(q.question), d(q.correct_answer), q.incorrect_answers.map(d), d(q.category), q.difficulty),
  )
}

interface TriviaApiResult {
  category: string
  difficulty: string
  question: { text: string }
  correctAnswer: string
  incorrectAnswers: string[]
}

// The Trivia API's questions are clearly worded; a mix of easy and medium keeps
// them approachable without being trivial.
async function fromTriviaApi(category: number, amount: number): Promise<Question[]> {
  const p = new URLSearchParams({ limit: String(amount), difficulties: 'easy,medium' })
  const alt = categoryById(category).alt
  if (category && alt) p.set('categories', alt)
  const res = await fetch(`https://the-trivia-api.com/v2/questions?${p}`)
  if (!res.ok) throw new Error(`Trivia API HTTP ${res.status}`)
  const json = (await res.json()) as TriviaApiResult[]
  if (!Array.isArray(json) || json.length < amount) throw new Error('Trivia API returned too few questions')
  const pretty = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  return json.map((q) => build(q.question.text, q.correctAnswer, q.incorrectAnswers, pretty(q.category), q.difficulty))
}

export type Source = 'opentdb' | 'triviaapi' | 'offline'

/** Fetches a fresh question set from the web, falling back gracefully. */
export async function fetchQuestions(
  category: number,
  amount: number,
): Promise<{ questions: Question[]; source: Source }> {
  // Prefer The Trivia API where it covers the topic; Open Trivia DB covers the rest.
  const sources: [Source, () => Promise<Question[]>][] = [
    ['triviaapi', () => fromTriviaApi(category, amount)],
    ['opentdb', () => fromOpenTdb(category, amount)],
  ]
  if (category !== 0 && !categoryById(category).alt) sources.reverse()
  for (const [source, load] of sources) {
    try {
      return { questions: await load(), source }
    } catch (e) {
      console.warn(`${source} failed`, e)
    }
  }
  const { OFFLINE_PACK } = await import('./offlinePack')
  const questions = shuffle(OFFLINE_PACK)
    .slice(0, amount)
    .map(([text, correct, ...wrong]) => build(text, correct, wrong, 'General Knowledge', 'medium'))
  return { questions, source: 'offline' }
}
