import { describe, expect, it } from 'vitest'
import { grade, solve } from './grade'
import { buildPractice, lessonConcepts, lessonNeedsReview, PRACTICE_SIZE } from './practice'
import { recordAnswers } from '../game/srs'

const T0 = new Date(2026, 5, 3, 12).getTime()
const done = { completions: 1, bestAccuracy: 1, lastCompletedAt: T0 }

describe('practice sessions', () => {
  it('needs at least one completed lesson', () => {
    expect(buildPractice({}, {}, T0, 1).items).toEqual([])
  })

  it('focuses on the weakest concepts from completed lessons only', () => {
    let memory = recordAnswers({}, ['rankings.order', 'rankings.identify', 'rankings.best5'], true, T0 - 48 * 3600_000)
    memory = recordAnswers(memory, ['rankings.order'], true, T0 - 3600_000)
    memory = recordAnswers(memory, ['rankings.best5'], false, T0 - 3600_000)
    const { items, focus } = buildPractice({ u1l1: done, u1l2: done }, memory, T0, 5)
    expect(items).toHaveLength(PRACTICE_SIZE)
    expect(new Set(items.map((e) => e.id)).size).toBe(PRACTICE_SIZE)
    expect(items.every((e) => e.id.startsWith('u1l1:') || e.id.startsWith('u1l2:'))).toBe(true)
    expect(focus[focus.length - 1]).not.toBe('rankings.best5')
    expect(focus.indexOf('rankings.best5')).toBeLessThan(focus.indexOf('rankings.order') === -1 ? 99 : focus.indexOf('rankings.order'))
    for (const e of items) expect(grade(e, solve(e)).correct).toBe(true)
  })

  it('flags lessons whose concepts have faded', () => {
    expect(lessonConcepts('u1l1')).toContain('rankings.order')
    const memory = recordAnswers({}, lessonConcepts('u1l1'), true, T0)
    expect(lessonNeedsReview('u1l1', memory, T0 + 3600_000)).toBe(false)
    expect(lessonNeedsReview('u1l1', memory, T0 + 10 * 24 * 3600_000)).toBe(true)
    expect(lessonNeedsReview('u3l1', memory, T0 + 10 * 24 * 3600_000)).toBe(false) // never practised
  })
})
