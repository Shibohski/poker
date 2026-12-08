import { describe, expect, it } from 'vitest'
import { Category, CATEGORY_NAMES, categoryOf, scoreHand } from '../engine/evaluator'
import { mulberry32 } from '../engine/rng'
import { dealHandOfCategory } from './deal'
import { buildHand, findTheNuts, handVsHand, nameTheHand, pickBestHand, whichBeats } from './rankings'
import { grade, solve } from '../lesson/grade'
import { showdown } from '../engine/compare'

const CATEGORIES = Object.values(Category) as Category[]

describe('dealHandOfCategory', () => {
  it.each(CATEGORIES)('deals category %i in 5 and 7 cards', (cat) => {
    const rng = mulberry32(cat + 1)
    for (let i = 0; i < 50; i++) {
      for (const n of [5, 7]) {
        const cards = dealHandOfCategory(cat, rng, n)
        expect(cards).toHaveLength(n)
        expect(new Set(cards).size).toBe(n)
        expect(categoryOf(scoreHand(cards))).toBe(cat)
      }
    }
  })
})

describe('generators produce valid, solvable exercises', () => {
  const runs = 60
  it('nameTheHand: 4 distinct options including the right one', () => {
    const rng = mulberry32(1)
    for (let i = 0; i < runs; i++) {
      const e = nameTheHand(rng, { cards: i % 2 ? 7 : 5 })
      const texts = e.options.map((o) => o.text)
      expect(new Set(texts).size).toBe(4)
      expect(grade(e, solve(e)).correct).toBe(true)
    }
  })

  it('whichBeats marks the higher category as correct', () => {
    const rng = mulberry32(2)
    for (let i = 0; i < runs; i++) {
      const e = whichBeats(rng)
      expect(e.options).toHaveLength(2)
      const [a, b] = e.options.map((o) => Object.entries(CATEGORY_NAMES).find(([, name]) => name === o.text)![0]).map(Number)
      expect(e.answer).toBe(a > b ? 0 : 1)
    }
  })

  it('pickBestHand always has a unique winner', () => {
    const rng = mulberry32(3)
    for (let i = 0; i < runs; i++) {
      const e = pickBestHand(rng)
      expect(showdown(e.board, e.hands).winners).toHaveLength(1)
    }
  })

  it('handVsHand modes produce the intended situations', () => {
    const rng = mulberry32(4)
    for (let i = 0; i < runs; i++) {
      const split = handVsHand(rng, { mode: 'split' })
      expect(showdown(split.board, split.hands).winners).toEqual([0, 1])
      const kicker = handVsHand(rng, { mode: 'kicker' })
      const [a, b] = kicker.hands.map((h) => scoreHand([...h, ...kicker.board]))
      expect(categoryOf(a)).toBe(categoryOf(b))
      const any = handVsHand(rng)
      expect(showdown(any.board, any.hands).winners).toHaveLength(1)
    }
  })

  it('buildHand: the solution is five of the seven cards', () => {
    const rng = mulberry32(5)
    for (let i = 0; i < runs; i++) {
      const e = buildHand(rng)
      expect(grade(e, solve(e)).correct).toBe(true)
      expect(grade(e, [...e.hole, ...e.board].slice(0, 4)).correct).toBe(false)
    }
  })

  it('findTheNuts: exactly one option is the nuts', () => {
    const rng = mulberry32(6)
    for (let i = 0; i < 20; i++) {
      const e = findTheNuts(rng)
      const scores = e.options.map((o) => scoreHand([...o.cards!, ...e.board!]))
      const best = Math.max(...scores)
      expect(scores.filter((s) => s === best)).toHaveLength(1)
      expect(scores[e.answer]).toBe(best)
    }
  })
})
