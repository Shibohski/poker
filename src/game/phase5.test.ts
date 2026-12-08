import { describe, expect, it } from 'vitest'
import { BADGES, newlyEarned } from './badges'
import { addDays } from './dates'
import { LEAGUE_SIZE, playerWeekXp, rivalsFor, rivalXp, settleLeague, standings, weekEndsAt, weekOf, zoneOf } from './league'
import { applySession, migrateProgress, newProgress, type Progress } from './progress'
import { FADING, MAX_HALF_LIFE_H, MIN_HALF_LIFE_H, recordAnswers, strength, updateMemory, weakest } from './srs'
import type { LessonSummary } from '../lesson/session'

const H = 3_600_000
const T0 = new Date(2026, 5, 3, 12).getTime() // a Wednesday, noon

const summary = (mistakes = 0, concepts = ['rankings.order']): LessonSummary => ({
  accuracy: 1 - mistakes / 10,
  mistakes,
  exercises: 10,
  durationMs: 60_000,
  log: Array.from({ length: 10 }, (_, i) => ({ itemId: `i${i}`, concepts, correct: i >= mistakes })),
})

describe('spaced repetition', () => {
  it('strength halves every half-life', () => {
    const m = { halfLifeH: 10, lastSeenAt: T0, correct: 1, wrong: 0 }
    expect(strength(m, T0)).toBe(1)
    expect(strength(m, T0 + 10 * H)).toBeCloseTo(0.5)
    expect(strength(m, T0 + 20 * H)).toBeCloseTo(0.25)
    expect(strength(undefined, T0)).toBe(0)
  })

  it('spaced correct answers double the half-life; crammed ones barely count; wrong ones halve it', () => {
    const a = updateMemory(undefined, true, T0)
    expect(a.halfLifeH).toBe(24)
    expect(updateMemory(a, true, T0 + 60_000).halfLifeH).toBeCloseTo(26.4)
    expect(updateMemory(a, true, T0 + 2 * H).halfLifeH).toBe(48)
    expect(updateMemory(a, false, T0 + 2 * H).halfLifeH).toBe(12)
  })

  it('half-life stays within 4 hours and 60 days', () => {
    let m = updateMemory(undefined, false, T0)
    for (let i = 1; i < 10; i++) m = updateMemory(m, false, T0 + i * H)
    expect(m.halfLifeH).toBe(MIN_HALF_LIFE_H)
    for (let i = 0; i < 30; i++) m = updateMemory(m, true, T0 + (i + 20) * 24 * H)
    expect(m.halfLifeH).toBe(MAX_HALF_LIFE_H)
  })

  it('ranks the weakest concepts first and flags fading ones', () => {
    let mem = recordAnswers({}, ['a', 'b'], true, T0)
    mem = recordAnswers(mem, ['b'], false, T0 + 2 * H)
    const w = weakest(mem, T0 + 30 * H)
    expect(w[0].concept).toBe('b')
    expect(w[0].strength).toBeLessThan(FADING)
  })
})

describe('simulated league', () => {
  it('weeks start on Monday', () => {
    expect(weekOf(T0)).toBe('2026-06-01')
    expect(weekOf(new Date(2026, 5, 7, 23).getTime())).toBe('2026-06-01')
    expect(weekOf(new Date(2026, 5, 8, 0, 1).getTime())).toBe('2026-06-08')
    expect(weekEndsAt('2026-06-01')).toBe(new Date(2026, 5, 8).getTime())
  })

  it('rivals are deterministic and their XP only grows', () => {
    const a = rivalsFor('2026-06-01', 2)
    expect(a).toEqual(rivalsFor('2026-06-01', 2))
    expect(a).toHaveLength(LEAGUE_SIZE - 1)
    expect(new Set(a.map((r) => r.name)).size).toBe(a.length)
    for (const r of a) {
      let prev = 0
      for (let h = 0; h <= 7 * 24; h += 6) {
        const xp = rivalXp(r, '2026-06-01', new Date(2026, 5, 1).getTime() + h * H)
        expect(xp).toBeGreaterThanOrEqual(prev)
        prev = xp
      }
      expect(prev).toBe(r.daily.reduce((x, y) => x + y, 0))
    }
  })

  it('higher tiers have stronger rivals', () => {
    const total = (tier: number) => rivalsFor('2026-06-01', tier).reduce((s, r) => s + r.daily.reduce((x, y) => x + y, 0), 0)
    expect(total(4)).toBeGreaterThan(total(0) * 2)
  })

  it('standings put the player in a 15-row table with zones', () => {
    const rows = standings('2026-06-01', 0, 10_000, T0)
    expect(rows).toHaveLength(15)
    expect(rows[0]).toMatchObject({ you: true, rank: 1 })
    expect(zoneOf(1, 0)).toBe('promote')
    expect(zoneOf(15, 0)).toBe('safe') // Penny can't demote
    expect(zoneOf(15, 2)).toBe('demote')
    expect(zoneOf(1, 5)).toBe('safe') // Diamond is the top
  })

  it('settling a finished week promotes a dominant player and ignores idle weeks', () => {
    const byDay = { '2026-06-02': 5000 }
    const start = { weekId: '2026-06-01', tier: 0, history: [] }
    const next = settleLeague(start, byDay, new Date(2026, 5, 9, 9).getTime())
    expect(next).toMatchObject({ weekId: '2026-06-08', tier: 1 })
    expect(next.history[0]).toMatchObject({ rank: 1, result: 'promoted' })
    const idle = settleLeague({ ...start, tier: 3 }, {}, new Date(2026, 5, 9).getTime())
    expect(idle).toMatchObject({ weekId: '2026-06-08', tier: 3, history: [] })
    expect(playerWeekXp(byDay, '2026-06-01')).toBe(5000)
  })
})

describe('badges', () => {
  it('first lesson + perfect run earn two badges, once', () => {
    const p = { ...newProgress(T0), onboarded: true }
    const r = applySession(p, { kind: 'lesson', lessonIds: ['u1l1'], summary: summary() }, T0)
    expect(r.rewards.badges).toEqual(expect.arrayContaining(['first-hand', 'perfect']))
    expect(r.progress.badges['first-hand']).toBe(T0)
    const again = applySession(r.progress, { kind: 'lesson', lessonIds: ['u1l2'], summary: summary() }, T0 + H)
    expect(again.rewards.badges).not.toContain('first-hand')
  })

  it('unit, night-owl and comeback badges', () => {
    const p: Progress = { ...newProgress(T0), lessons: Object.fromEntries(['u1l1', 'u1l2', 'u1l3', 'u1l4', 'u1cp'].map((id) => [id, { completions: 1, bestAccuracy: 1, lastCompletedAt: T0 }])) }
    const ids = (now: number, awayMs: number | null) => newlyEarned(p, { now, awayMs })
    expect(ids(T0, null)).toContain('unit-u1')
    expect(ids(new Date(2026, 5, 3, 23).getTime(), null)).toContain('night-owl')
    expect(ids(T0, 8 * 24 * H)).toContain('comeback')
    expect(ids(T0, 2 * 24 * H)).not.toContain('comeback')
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
})

describe('progress migration', () => {
  it('upgrades a v1 save without losing anything', () => {
    const v1 = {
      onboarded: true,
      createdAt: T0,
      settings: { dailyGoalXp: 20, heartsEnabled: false, soundOn: true, fourColorDeck: true },
      xp: { total: 75, byDay: { '2026-06-01': 25, '2026-06-02': 10, '2026-06-03': 40 } },
      streak: { current: 1, longest: 3, lastGoalDate: '2026-06-03', freezes: 0, frozenDates: [] },
      hearts: { count: 3, lastRefillAt: T0 },
      lessons: { u1l1: { completions: 2, bestAccuracy: 1, lastCompletedAt: T0 } },
      stats: { sessions: 4, perfectSessions: 1, answers: 40, correct: 36 },
    }
    const p = migrateProgress(v1 as unknown as Partial<Progress>, 1)
    expect(p.settings).toEqual(v1.settings)
    expect(p.xp).toEqual(v1.xp)
    expect(p.lessons).toEqual(v1.lessons)
    expect(p.stats).toMatchObject({ sessions: 4, practiceSessions: 0, lastSessionAt: null })
    expect(p.concepts).toEqual({})
    expect(p.badges).toEqual({})
    expect(p.league).toEqual({ weekId: null, tier: 0, history: [] })
    expect(p.goalDays).toEqual(['2026-06-01', '2026-06-03'])
  })

  it('practice sessions count, restore a heart and never mark lessons complete', () => {
    const p = { ...newProgress(T0), hearts: { count: 2, lastRefillAt: T0 } }
    const r = applySession(p, { kind: 'practice', lessonIds: [], summary: summary(1) }, T0)
    expect(r.progress.hearts.count).toBe(3)
    expect(r.progress.stats.practiceSessions).toBe(1)
    expect(r.progress.lessons).toEqual({})
    expect(r.progress.goalDays).toEqual([])
    expect(addDays('2026-06-01', 1)).toBe('2026-06-02')
  })
})
