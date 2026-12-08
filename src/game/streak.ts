import { addDays, type DateKey, daysBetween } from './dates'

/**
 * A streak counts consecutive days on which the daily XP goal was met.
 * A streak freeze is earned at every 7-day milestone (max 2 held) and is spent
 * automatically to cover a missed day.
 */

export const MAX_FREEZES = 2

export interface StreakState {
  current: number
  longest: number
  lastGoalDate: DateKey | null
  freezes: number
  /** Days covered by a freeze (for the calendar). */
  frozenDates: DateKey[]
}

export const emptyStreak = (): StreakState => ({ current: 0, longest: 0, lastGoalDate: null, freezes: 0, frozenDates: [] })

/** Bring the streak up to date on `today`: spend freezes on missed days, or reset. */
export function reconcileStreak(s: StreakState, today: DateKey): StreakState {
  if (!s.lastGoalDate || s.current === 0) return s
  const gap = daysBetween(s.lastGoalDate, today)
  if (gap <= 1) return s
  const missed = gap - 1
  if (s.freezes >= missed) {
    const covered = Array.from({ length: missed }, (_, i) => addDays(s.lastGoalDate!, i + 1))
    return { ...s, freezes: s.freezes - missed, lastGoalDate: addDays(today, -1), frozenDates: [...s.frozenDates, ...covered] }
  }
  return { ...s, current: 0 }
}

export interface GoalMetResult {
  streak: StreakState
  extended: boolean
  freezeEarned: boolean
}

export function recordGoalMet(s: StreakState, today: DateKey): GoalMetResult {
  const r = reconcileStreak(s, today)
  if (r.lastGoalDate === today) return { streak: r, extended: false, freezeEarned: false }
  const current = r.current + 1
  const freezeEarned = current % 7 === 0 && r.freezes < MAX_FREEZES
  return {
    streak: {
      ...r,
      current,
      longest: Math.max(r.longest, current),
      lastGoalDate: today,
      freezes: r.freezes + (freezeEarned ? 1 : 0),
    },
    extended: true,
    freezeEarned,
  }
}

/** True when the streak is alive but today's goal isn't met yet. */
export const streakAtRisk = (s: StreakState, today: DateKey): boolean => s.current > 0 && s.lastGoalDate !== today
