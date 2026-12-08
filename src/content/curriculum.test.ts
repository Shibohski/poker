import { describe, expect, it } from 'vitest'
import { curriculum } from './curriculum'

describe('curriculum outline', () => {
  it('has unique unit and lesson ids', () => {
    const ids = curriculum.flatMap((u) => [u.id, ...u.lessons.map((l) => l.id)])
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('every available unit ends with a checkpoint', () => {
    for (const unit of curriculum.filter((u) => u.available)) {
      expect(unit.lessons.length).toBeGreaterThan(0)
      expect(unit.lessons.at(-1)?.kind).toBe('checkpoint')
    }
  })

  it('units are numbered 1..n in order', () => {
    expect(curriculum.map((u) => u.number)).toEqual(curriculum.map((_, i) => i + 1))
  })
})
