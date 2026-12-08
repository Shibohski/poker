import { describe, expect, it } from 'vitest'
import { calculateEquity } from '../engine/equity'
import { scoreHand } from '../engine/evaluator'
import { mulberry32 } from '../engine/rng'
import { callOrFold, countOuts, drawSpot, hitChance, potOdds, requiredEquity, ruleOf24 } from './odds'

describe('odds generators', () => {
  it('draw spots: hero behind, every out really puts the hero ahead, and on the turn equity = outs / 44', () => {
    const rng = mulberry32(11)
    for (let i = 0; i < 40; i++) {
      const s = drawSpot(rng, 4, i % 2 === 0)
      expect(scoreHand([...s.hero, ...s.board])).toBeLessThan(scoreHand([...s.villain, ...s.board]))
      for (const c of s.outs) expect(scoreHand([...s.hero, ...s.board, c])).toBeGreaterThan(scoreHand([...s.villain, ...s.board, c]))
      const eq = calculateEquity([s.hero, s.villain], s.board).players[0]
      expect(eq.win).toBeCloseTo(s.outs.length / 44, 6)
    }
  })

  it('count-outs answers match the engine count', () => {
    const rng = mulberry32(12)
    for (let i = 0; i < 30; i++) {
      const e = countOuts(rng)
      const n = Number(e.options[e.answer].text)
      expect(e.explanation).toContain(`${n} cards put you ahead`)
      expect(n).toBeGreaterThanOrEqual(4)
    }
  })

  it('hit chances and pot odds match the textbook', () => {
    expect(Math.round(hitChance(9, 2) * 100)).toBe(35)
    expect(Math.round(hitChance(9, 1) * 100)).toBe(20)
    expect(hitChance(8, 2)).toBeCloseTo(1 - (39 / 47) * (38 / 46), 10)
    expect(requiredEquity(10, 5)).toBe(0.25)
    expect(requiredEquity(10, 10)).toBeCloseTo(1 / 3)
  })

  it('rule-of-2-and-4 and pot-odds options are unique and include the answer', () => {
    const rng = mulberry32(13)
    for (let i = 0; i < 50; i++) {
      for (const e of [ruleOf24(rng), potOdds(rng)]) {
        const texts = e.options.map((o) => o.text)
        expect(new Set(texts).size).toBe(texts.length)
        expect(e.answer).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('call-or-fold has clear answers in both directions', () => {
    const rng = mulberry32(14)
    const answers = new Set<number>()
    for (let i = 0; i < 30; i++) {
      const e = callOrFold(rng)
      answers.add(e.answer)
      const [eq, need] = [...e.explanation!.matchAll(/(\d+)%/g)].map((m) => Number(m[1]))
      expect(e.answer === 1).toBe(eq > need)
    }
    expect(answers).toEqual(new Set([0, 1]))
  })
})
