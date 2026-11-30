// Global leaderboard + averages, backed by a Supabase project (see supabase/schema.sql).
// The publishable/anon key is designed to be public; row-level security limits it
// to reading scores and adding new ones. Everything here is optional: without
// configuration the online features simply don't appear.

const BASE = import.meta.env.VITE_SUPABASE_URL?.replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_KEY

export const onlineEnabled = !!(BASE && KEY)

async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY!, 'content-type': 'application/json', ...init.headers },
  })
  if (!res.ok) throw new Error(`Leaderboard HTTP ${res.status}`)
  const text = await res.text()
  return (text ? JSON.parse(text) : null) as T
}

export interface ScoreEntry {
  player_code: string
  name: string
  avatar: string
  color: number
  category: number
  score: number
  correct: number
  total: number
  mode: 'solo' | 'duel'
}

export interface LeaderRow {
  player_code: string
  name: string
  avatar: string
  color: number
  best: number
  correct: number
  total: number
}

interface Agg {
  games: number
  accuracy: number | null
  ppq: number | null
  beat: number | null
}

export interface Comparison {
  scope: 'topic' | 'everyone'
  games: number
  accuracy: number
  ppq: number
  beat: number
}

export async function submitScore(entry: ScoreEntry): Promise<void> {
  await api('scores', { method: 'POST', body: JSON.stringify(entry), headers: { prefer: 'return=minimal' } })
}

/** Compares a game to everyone else's (uses topic stats once a topic has enough games). */
export async function compare(category: number, pointsPerQuestion: number): Promise<Comparison | null> {
  const r = await api<{ overall: Agg; category: Agg }>('rpc/compare', {
    method: 'POST',
    body: JSON.stringify({ cat: category, ppq: pointsPerQuestion }),
  })
  const pick = (a: Agg, scope: Comparison['scope']): Comparison | null =>
    a && a.games > 0 && a.accuracy !== null && a.ppq !== null && a.beat !== null
      ? { scope, games: a.games, accuracy: a.accuracy, ppq: a.ppq, beat: a.beat }
      : null
  return (r.category?.games >= 15 ? pick(r.category, 'topic') : null) ?? pick(r.overall, 'everyone')
}

export async function fetchLeaderboard(period: 'week' | 'all'): Promise<LeaderRow[]> {
  return api<LeaderRow[]>(
    `leaderboard_${period}?select=player_code,name,avatar,color,best,correct,total&order=best.desc,created_at.asc&limit=50`,
  )
}
