export interface Profile {
  code: string
  name: string
  avatar: string
  color: number
}

export type PublicProfile = Profile

export interface Friend extends Profile {
  addedAt: number
  wins: number
  losses: number
  draws: number
}

export type Difficulty = 'any' | 'easy' | 'medium' | 'hard'

export interface MatchSettings {
  category: number // 0 = mixed
  difficulty: Difficulty
  amount: number
}

export interface Question {
  text: string
  answers: string[]
  correct: number
  category: string
  difficulty: string
}

export interface Answer {
  choice: number | null
  ms: number
}

export type Msg =
  | { t: 'hello'; profile: PublicProfile; reply?: boolean }
  | { t: 'challenge'; id: string; settings: MatchSettings }
  | { t: 'challenge-reply'; id: string; accept: boolean }
  | { t: 'challenge-cancel'; id: string }
  | { t: 'start'; id: string; settings: MatchSettings; questions: Question[] }
  | { t: 'answer'; id: string; index: number; choice: number | null; ms: number }
  | { t: 'next'; id: string; index: number }
  | { t: 'leave'; id: string }
  | { t: 'emote'; id: string; emoji: string }

export interface HistoryEntry {
  id: string
  at: number
  opponent: string | null
  category: number
  myScore: number
  oppScore: number
  correct: number
  total: number
}
