import type { AttemptLog } from '../lesson/session'

export type SessionKind = 'lesson' | 'checkpoint' | 'testout' | 'practice' | 'play'

export interface XpBreakdown {
  base: number
  perfect: number
  combo: number
  total: number
}

const BASE: Record<SessionKind, number> = { lesson: 10, checkpoint: 25, testout: 25, practice: 5, play: 5 }
const PERFECT_BONUS: Record<SessionKind, number> = { lesson: 5, checkpoint: 10, testout: 10, practice: 5, play: 5 }

/** +2 XP for every 5 answers in a row that are correct. */
export function comboBonus(log: readonly AttemptLog[]): number {
  let run = 0
  let bonus = 0
  for (const a of log) {
    run = a.correct ? run + 1 : 0
    if (run > 0 && run % 5 === 0) bonus += 2
  }
  return bonus
}

export function sessionXp(kind: SessionKind, mistakes: number, log: readonly AttemptLog[]): XpBreakdown {
  const base = BASE[kind]
  const perfect = mistakes === 0 ? PERFECT_BONUS[kind] : 0
  const combo = comboBonus(log)
  return { base, perfect, combo, total: base + perfect + combo }
}
