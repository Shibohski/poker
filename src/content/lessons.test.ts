import { describe, expect, it } from 'vitest'
import { curriculum } from './curriculum'
import { LESSON_CONTENT } from './lessons'
import { isExercise } from './schema'
import { buildItems } from '../lesson/build'
import { grade, solve } from '../lesson/grade'

describe('lesson content', () => {
  const available = curriculum.filter((u) => u.available).flatMap((u) => u.lessons)
  const withContent = available.filter((l) => LESSON_CONTENT[l.id])

  it('Unit 1 is fully written', () => {
    for (const l of curriculum[0].lessons) expect(LESSON_CONTENT[l.id], l.id).toBeDefined()
  })

  it.each(withContent.map((l) => [l.id] as const))('%s builds valid, solvable items for many seeds', (id) => {
    for (let seed = 1; seed <= 15; seed++) {
      const items = buildItems(LESSON_CONTENT[id], seed)
      const exercises = items.filter(isExercise)
      expect(exercises.length).toBeGreaterThanOrEqual(8)
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
      for (const e of exercises) {
        expect(e.concepts.length, e.id).toBeGreaterThan(0)
        if (e.kind === 'multipleChoice') expect(e.answer).toBeLessThan(e.options.length)
        expect(grade(e, solve(e)).correct, e.id).toBe(true)
      }
    }
  })

  it('the same seed builds the same lesson', () => {
    expect(buildItems(LESSON_CONTENT.u1l2, 42)).toEqual(buildItems(LESSON_CONTENT.u1l2, 42))
  })
})
