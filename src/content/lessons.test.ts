import { describe, expect, it } from 'vitest'
import { curriculum } from './curriculum'
import { LESSON_CONTENT } from './lessons'
import { CONCEPTS } from './concepts'
import { isExercise } from './schema'
import { buildItems } from '../lesson/build'
import { grade, solve } from '../lesson/grade'

describe('lesson content', () => {
  const available = curriculum.filter((u) => u.available).flatMap((u) => u.lessons)
  const withContent = available.filter((l) => LESSON_CONTENT[l.id])

  it('every available unit is fully written', () => {
    for (const l of available) expect(LESSON_CONTENT[l.id], l.id).toBeDefined()
  })

  it.each(withContent.map((l) => [l.id] as const))('%s builds valid, solvable items for many seeds', (id) => {
    for (let seed = 1; seed <= 15; seed++) {
      const items = buildItems(LESSON_CONTENT[id], seed)
      const exercises = items.filter(isExercise)
      expect(exercises.length).toBeGreaterThanOrEqual(8)
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
      for (const e of exercises) {
        expect(e.concepts.length, e.id).toBeGreaterThan(0)
        for (const c of e.concepts) expect(Object.keys(CONCEPTS), `${e.id}: ${c}`).toContain(c)
        if (e.kind === 'multipleChoice') {
          expect(e.answer).toBeLessThan(e.options.length)
          const texts = e.options.filter((o) => o.text).map((o) => o.text)
          expect(new Set(texts).size, `${e.id} has duplicate options`).toBe(texts.length)
        }
        if (e.kind === 'sort') {
          expect(e.start, e.id).toBeDefined()
          expect(e.start!.every((v, i) => v === i), `${e.id} starts solved`).toBe(false)
          expect([...e.start!].sort()).toEqual(e.items.map((_, i) => i))
        }
        if (e.kind === 'pickSeat' && e.active) expect(e.active).toContain(e.answer)
        if (e.kind === 'rangeCells') expect(new Set(e.candidates).size).toBe(e.candidates.length)
        // A wrong answer must be graded wrong.
        if (e.kind === 'multipleChoice' || e.kind === 'actionDecision') expect(grade(e, (solve(e) as number) === 0 ? 1 : 0).correct).toBe(false)
        expect(grade(e, solve(e)).correct, e.id).toBe(true)
      }
    }
  })

  it('the same seed builds the same lesson', () => {
    expect(buildItems(LESSON_CONTENT.u1l2, 42)).toEqual(buildItems(LESSON_CONTENT.u1l2, 42))
  })
})
