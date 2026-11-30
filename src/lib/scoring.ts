import type { Answer, Question } from './types'

export const QUESTION_MS = 15000

/** 500 for a correct answer plus up to 500 for speed. */
export function points(a: Answer | undefined, q: Question): number {
  if (!a || a.choice === null || a.choice !== q.correct) return 0
  const speed = Math.max(0, 1 - a.ms / QUESTION_MS)
  return 500 + Math.round(500 * speed)
}

export function total(answers: (Answer | undefined)[], qs: Question[]): number {
  return qs.reduce((sum, q, i) => sum + points(answers[i], q), 0)
}

export function correctCount(answers: (Answer | undefined)[], qs: Question[]): number {
  return qs.filter((q, i) => answers[i]?.choice === q.correct).length
}
