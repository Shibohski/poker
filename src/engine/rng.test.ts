import { describe, expect, it } from 'vitest'
import { mulberry32, sample, shuffle } from './rng'

describe('rng', () => {
  it('is deterministic for a seed', () => {
    const a = mulberry32(42)
    const b = mulberry32(42)
    for (let i = 0; i < 100; i++) expect(a()).toBe(b())
  })

  it('stays in [0, 1)', () => {
    const r = mulberry32(7)
    for (let i = 0; i < 10_000; i++) {
      const x = r()
      expect(x >= 0 && x < 1).toBe(true)
    }
  })

  it('shuffle is a permutation', () => {
    const items = Array.from({ length: 52 }, (_, i) => i)
    const shuffled = shuffle(items.slice(), mulberry32(1))
    expect(shuffled).not.toEqual(items)
    expect(shuffled.slice().sort((x, y) => x - y)).toEqual(items)
  })

  it('sample draws distinct items without mutating input', () => {
    const items = [1, 2, 3, 4, 5]
    const s = sample(items, 3, mulberry32(3))
    expect(new Set(s).size).toBe(3)
    expect(items).toEqual([1, 2, 3, 4, 5])
  })
})
