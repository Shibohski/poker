import type { LessonSummary } from '../lesson/session'
import { type DateKey, dateKey } from './dates'
import { newlyEarned } from './badges'
import { gainHeart, type HeartsState, MAX_HEARTS, refillHearts } from './hearts'
import { emptyLeague, type LeagueState, settleLeague } from './league'
import { type MemoryMap } from './srs'
import { levelInfo } from './levels'
import { emptyStreak, reconcileStreak, recordGoalMet, type StreakState } from './streak'
import { type SessionKind, sessionXp, type XpBreakdown } from './xp'

/** Everything persisted about the player. Bump PROGRESS_VERSION and add a migration on change. */
export const PROGRESS_VERSION = 2

export const DAILY_GOALS = [
  { xp: 10, label: 'Casual' },
  { xp: 20, label: 'Regular' },
  { xp: 30, label: 'Serious' },
  { xp: 50, label: 'Intense' },
] as const

export interface LessonRecord {
  completions: number
  bestAccuracy: number
  lastCompletedAt: number
}

export interface Settings {
  dailyGoalXp: number
  heartsEnabled: boolean
  soundOn: boolean
  fourColorDeck: boolean
}

export interface Progress {
  onboarded: boolean
  createdAt: number
  settings: Settings
  xp: { total: number; byDay: Record<DateKey, number> }
  streak: StreakState
  hearts: HeartsState
  lessons: Record<string, LessonRecord>
  stats: { sessions: number; perfectSessions: number; practiceSessions: number; answers: number; correct: number; lastSessionAt: number | null }
  // v2
  /** Spaced-repetition memory per concept. */
  concepts: MemoryMap
  /** Badge id → when it was earned. */
  badges: Record<string, number>
  league: LeagueState
  /** Days the daily goal was met (for the streak calendar), most recent last. */
  goalDays: DateKey[]
}

export function newProgress(now = Date.now()): Progress {
  return {
    onboarded: false,
    createdAt: now,
    settings: { dailyGoalXp: 20, heartsEnabled: true, soundOn: true, fourColorDeck: false },
    xp: { total: 0, byDay: {} },
    streak: emptyStreak(),
    hearts: { count: MAX_HEARTS, lastRefillAt: now },
    lessons: {},
    stats: { sessions: 0, perfectSessions: 0, practiceSessions: 0, answers: 0, correct: 0, lastSessionAt: null },
    concepts: {},
    badges: {},
    league: emptyLeague(),
    goalDays: [],
  }
}

/**
 * Upgrade a saved progress object from any earlier version. Missing fields are filled
 * from defaults; nothing the player earned is dropped.
 */
export function migrateProgress(saved: Partial<Progress>, fromVersion: number): Progress {
  const base = newProgress(typeof saved.createdAt === 'number' ? saved.createdAt : Date.now())
  const p: Progress = {
    ...base,
    ...saved,
    settings: { ...base.settings, ...saved.settings },
    xp: { ...base.xp, ...saved.xp },
    streak: { ...base.streak, ...saved.streak },
    hearts: { ...base.hearts, ...saved.hearts },
    stats: { ...base.stats, ...saved.stats },
    league: { ...base.league, ...saved.league },
  }
  if (fromVersion < 2) {
    // v1 → v2: rebuild goal days from the XP log against the current goal (best effort).
    p.goalDays = Object.entries(p.xp.byDay)
      .filter(([, xp]) => xp >= p.settings.dailyGoalXp)
      .map(([day]) => day)
      .sort()
  }
  return p
}

export const xpToday = (p: Progress, now = Date.now()): number => p.xp.byDay[dateKey(now)] ?? 0

export interface SessionResult {
  kind: SessionKind
  /** Lessons to mark complete (one lesson, or every lesson of a unit for a test-out). */
  lessonIds: string[]
  summary: LessonSummary
}

export interface Rewards {
  xp: XpBreakdown
  goalJustMet: boolean
  streakExtended: boolean
  freezeEarned: boolean
  streak: number
  levelUp: number | null
  heartGained: boolean
  badges: string[]
}

/** Apply a finished session. Pure: returns the new progress and what to celebrate. */
export function applySession(p: Progress, result: SessionResult, now = Date.now()): { progress: Progress; rewards: Rewards } {
  const today = dateKey(now)
  const xp = sessionXp(result.kind, result.summary.mistakes, result.summary.log)
  const before = p.xp.byDay[today] ?? 0
  const after = before + xp.total
  const goal = p.settings.dailyGoalXp
  const goalJustMet = before < goal && after >= goal

  let streak = reconcileStreak(p.streak, today)
  let streakExtended = false
  let freezeEarned = false
  if (after >= goal) {
    const r = recordGoalMet(streak, today)
    streak = r.streak
    streakExtended = r.extended
    freezeEarned = r.freezeEarned
  }

  const lessons = { ...p.lessons }
  if (result.kind !== 'practice') {
    for (const id of result.lessonIds) {
      const old = lessons[id]
      lessons[id] = {
        completions: (old?.completions ?? 0) + 1,
        bestAccuracy: Math.max(old?.bestAccuracy ?? 0, result.summary.accuracy),
        lastCompletedAt: now,
      }
    }
  }

  // Practice earns a heart back.
  const hearts = result.kind === 'practice' ? gainHeart(p.hearts, now) : refillHearts(p.hearts, now)
  const levelBefore = levelInfo(p.xp.total).level
  const total = p.xp.total + xp.total
  const levelAfter = levelInfo(total).level
  const correct = result.summary.log.filter((a) => a.correct).length

  const next: Progress = {
    ...p,
    xp: { total, byDay: { ...p.xp.byDay, [today]: after } },
    streak,
    lessons,
    hearts,
    goalDays: after >= goal && !p.goalDays.includes(today) ? [...p.goalDays, today].slice(-400) : p.goalDays,
    stats: {
      sessions: p.stats.sessions + 1,
      perfectSessions: p.stats.perfectSessions + (result.summary.mistakes === 0 ? 1 : 0),
      practiceSessions: p.stats.practiceSessions + (result.kind === 'practice' ? 1 : 0),
      answers: p.stats.answers + result.summary.log.length,
      correct: p.stats.correct + correct,
      lastSessionAt: now,
    },
  }
  const badges = newlyEarned(next, { now, awayMs: p.stats.lastSessionAt === null ? null : now - p.stats.lastSessionAt })
  for (const id of badges) next.badges = { ...next.badges, [id]: now }

  return {
    progress: next,
    rewards: {
      xp,
      goalJustMet,
      streakExtended,
      freezeEarned,
      streak: streak.current,
      levelUp: levelAfter > levelBefore ? levelAfter : null,
      heartGained: result.kind === 'practice' && hearts.count > p.hearts.count,
      badges,
    },
  }
}

/** Housekeeping when the app opens: refill hearts and settle any missed streak days. */
export function refreshProgress(p: Progress, now = Date.now()): Progress {
  return {
    ...p,
    hearts: refillHearts(p.hearts, now),
    streak: reconcileStreak(p.streak, dateKey(now)),
    league: settleLeague(p.league, p.xp.byDay, now),
  }
}
