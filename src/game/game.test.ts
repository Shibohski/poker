import { describe, expect, it } from 'vitest'
import { addDays, dateKey, daysBetween, lastDays } from './dates'
import { gainHeart, loseHeart, MAX_HEARTS, msUntilNextHeart, refillHearts, REFILL_MS } from './hearts'
import { levelInfo, xpForLevel } from './levels'
import { applySession, newProgress, refreshProgress, xpToday } from './progress'
import { emptyStreak, reconcileStreak, recordGoalMet, streakAtRisk } from './streak'
import { comboBonus, sessionXp } from './xp'
import type { LessonSummary } from '../lesson/session'

const at = (iso: string) => new Date(iso).getTime()
const log = (pattern: string) => [...pattern].map((ch, i) => ({ itemId: `i${i}`, concepts: ['c'], correct: ch === '1' }))
const summary = (pattern: string): LessonSummary => {
  const l = log(pattern)
  const mistakes = l.filter((a) => !a.correct).length
  return { accuracy: 1 - mistakes / l.length, mistakes, exercises: l.length, durationMs: 60_000, log: l }
}

describe('dates', () => {
  it('formats local dates and counts days across month ends', () => {
    expect(dateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(daysBetween('2026-02-27', '2026-03-02')).toBe(3)
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(lastDays(3, '2026-03-01')).toEqual(['2026-02-27', '2026-02-28', '2026-03-01'])
  })
})

describe('xp', () => {
  it('awards base + perfect + combo', () => {
    expect(sessionXp('lesson', 0, log('1111111111'))).toEqual({ base: 10, perfect: 5, combo: 4, total: 19 })
    expect(sessionXp('lesson', 1, log('1111011111'))).toEqual({ base: 10, perfect: 0, combo: 2, total: 12 })
    expect(sessionXp('checkpoint', 0, log('1')).total).toBe(35)
    expect(comboBonus(log('11110111110'))).toBe(2)
  })
})

describe('levels', () => {
  it('has a gently rising curve', () => {
    expect(xpForLevel(1)).toBe(0)
    expect(xpForLevel(2)).toBe(60)
    expect(xpForLevel(3)).toBe(135)
    expect(levelInfo(0)).toMatchObject({ level: 1, into: 0, span: 60 })
    expect(levelInfo(59).level).toBe(1)
    expect(levelInfo(60).level).toBe(2)
    expect(levelInfo(100)).toMatchObject({ level: 2, into: 40, span: 75 })
  })
})

describe('hearts', () => {
  const t0 = at('2026-06-01T10:00:00')
  it('loses one per mistake and refills one every 4 hours', () => {
    let h = { count: MAX_HEARTS, lastRefillAt: t0 }
    h = loseHeart(h, t0)
    h = loseHeart(h, t0 + 1000)
    expect(h.count).toBe(3)
    expect(msUntilNextHeart(h, t0 + 1000)).toBe(REFILL_MS - 1000)
    expect(refillHearts(h, t0 + REFILL_MS).count).toBe(4)
    expect(refillHearts(h, t0 + 2 * REFILL_MS).count).toBe(5)
    expect(refillHearts(h, t0 + 10 * REFILL_MS).count).toBe(5)
    expect(msUntilNextHeart(refillHearts(h, t0 + 2 * REFILL_MS), t0 + 2 * REFILL_MS)).toBeNull()
  })

  it('never goes below zero; practice adds one', () => {
    let h = { count: 0, lastRefillAt: t0 }
    h = loseHeart(h, t0)
    expect(h.count).toBe(0)
    expect(gainHeart(h, t0).count).toBe(1)
  })
})

describe('streak', () => {
  it('extends on consecutive days and ignores a second goal the same day', () => {
    let s = recordGoalMet(emptyStreak(), '2026-06-01').streak
    s = recordGoalMet(s, '2026-06-01').streak
    expect(s.current).toBe(1)
    s = recordGoalMet(s, '2026-06-02').streak
    expect(s.current).toBe(2)
    expect(streakAtRisk(s, '2026-06-03')).toBe(true)
    expect(streakAtRisk(s, '2026-06-02')).toBe(false)
  })

  it('resets after a missed day without freezes', () => {
    const s = recordGoalMet(emptyStreak(), '2026-06-01').streak
    expect(reconcileStreak(s, '2026-06-02').current).toBe(1)
    expect(reconcileStreak(s, '2026-06-03').current).toBe(0)
  })

  it('earns a freeze at 7 days and spends it on a missed day', () => {
    let s = emptyStreak()
    let earned = false
    for (let d = 1; d <= 7; d++) {
      const r = recordGoalMet(s, `2026-06-0${d}`)
      s = r.streak
      earned ||= r.freezeEarned
    }
    expect(earned).toBe(true)
    expect(s.freezes).toBe(1)
    // Skip June 8, play June 9: the freeze covers it.
    const r = recordGoalMet(s, '2026-06-09')
    expect(r.streak.current).toBe(8)
    expect(r.streak.freezes).toBe(0)
    expect(r.streak.frozenDates).toEqual(['2026-06-08'])
  })
})

describe('applySession', () => {
  const now = at('2026-06-01T12:00:00')

  it('adds XP, records the lesson and meets the daily goal', () => {
    const p = { ...newProgress(now), onboarded: true }
    const { progress, rewards } = applySession(p, { kind: 'lesson', lessonIds: ['u1l1'], summary: summary('1111111111') }, now)
    expect(rewards.xp.total).toBe(19)
    expect(rewards.goalJustMet).toBe(false) // goal 20
    expect(xpToday(progress, now)).toBe(19)
    expect(progress.lessons.u1l1.completions).toBe(1)

    const second = applySession(progress, { kind: 'lesson', lessonIds: ['u1l2'], summary: summary('10') }, now + 1000)
    expect(second.rewards.goalJustMet).toBe(true)
    expect(second.rewards.streakExtended).toBe(true)
    expect(second.progress.streak.current).toBe(1)
    expect(second.progress.stats).toMatchObject({ sessions: 2, perfectSessions: 1, answers: 12, correct: 11 })
  })

  it('reports level-ups', () => {
    const p = { ...newProgress(now), xp: { total: 55, byDay: {} } }
    expect(applySession(p, { kind: 'lesson', lessonIds: ['x'], summary: summary('1') }, now).rewards.levelUp).toBe(2)
  })

  it('test-outs complete every lesson they cover; practice gives a heart and no lesson credit', () => {
    const p = { ...newProgress(now), hearts: { count: 2, lastRefillAt: now } }
    const t = applySession(p, { kind: 'testout', lessonIds: ['a', 'b'], summary: summary('11') }, now)
    expect(Object.keys(t.progress.lessons)).toEqual(['a', 'b'])
    const pr = applySession(p, { kind: 'practice', lessonIds: ['a'], summary: summary('11') }, now)
    expect(pr.progress.lessons).toEqual({})
    expect(pr.progress.hearts.count).toBe(3)
    expect(pr.rewards.heartGained).toBe(true)
  })

  it('refreshProgress refills hearts and settles the streak', () => {
    const p = { ...newProgress(now), hearts: { count: 1, lastRefillAt: now }, streak: { ...emptyStreak(), current: 3, longest: 3, lastGoalDate: '2026-06-01' } }
    const later = refreshProgress(p, at('2026-06-04T12:00:00'))
    expect(later.hearts.count).toBe(5)
    expect(later.streak.current).toBe(0)
  })
})
