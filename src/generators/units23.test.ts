import { describe, expect, it } from 'vitest'
import { facingSpot } from '../content/ranges/6max-100bb'
import { orderAmong } from '../engine/positions'
import { handClassOf } from '../engine/ranges'
import { mulberry32 } from '../engine/rng'
import { actionInfo } from '../lesson/actions'
import { grade, solve } from '../lesson/grade'
import { actingOrder, potSize, whoActs, whoHasPosition } from './positions'
import { dominationQuiz, facingOpen, openOrFold, rangeCells } from './starting'

describe('position generators', () => {
  it('whoActs answers match the engine acting order', () => {
    const rng = mulberry32(3)
    for (let i = 0; i < 200; i++) {
      const e = whoActs(rng, { street: 'postflop' })
      const order = orderAmong(e.active!, 'flop')
      expect([order[0], order[order.length - 1]]).toContain(e.answer)
      expect(e.prompt.includes('first') ? order[0] : order[order.length - 1]).toBe(e.answer)
    }
  })

  it('the button always has position, the small blind never does', () => {
    const rng = mulberry32(4)
    for (let i = 0; i < 200; i++) {
      const e = whoHasPosition(rng)
      if (e.active!.includes('BTN')) expect(e.answer).toBe('BTN')
      if (e.active!.includes('SB')) expect(e.answer).not.toBe('SB')
    }
  })

  it('acting-order sorts list seats in order', () => {
    const e = actingOrder(mulberry32(1), { street: 'postflop' })
    expect(e.items).toHaveLength(4)
    expect(e.items.findIndex((t) => t.includes('(BTN)'))).toBeOneOf([-1, 3])
  })

  it('pot size counts dead blinds exactly once', () => {
    const rng = mulberry32(5)
    for (let i = 0; i < 100; i++) {
      const e = potSize(rng)
      const m = /raises to ([\d.]+)bb, the (.+) calls/.exec(e.prompt)!
      const size = Number(m[1])
      const caller = m[2]
      const dead = caller === 'Small Blind' ? 1 : caller === 'Big Blind' ? 0.5 : 1.5
      expect(e.options[e.answer].text).toBe(`${size * 2 + dead}bb`)
    }
  })
})

describe('starting-hand generators', () => {
  it('open-or-fold produces both raises and folds', () => {
    const rng = mulberry32(6)
    const actions = new Set(Array.from({ length: 60 }, () => actionInfo(openOrFold(rng)).action))
    expect(actions).toEqual(new Set(['raise', 'fold']))
  })

  it('facing-an-open produces all three actions and trouble hands always fold vs UTG', () => {
    const rng = mulberry32(7)
    const actions = new Set(Array.from({ length: 90 }, () => actionInfo(facingOpen(rng)).action))
    expect(actions).toEqual(new Set(['raise', 'call', 'fold']))
    for (let i = 0; i < 40; i++) {
      const e = facingOpen(rng, { spots: ['CO-vs-UTG'], hands: 'KJo, QJo, KTo, ATo, AJo, A9o' })
      expect(actionInfo(e).action).toBe('fold')
    }
  })

  it('facing-open tables show the opener bet and fold the seats in between', () => {
    const info = actionInfo({ kind: 'actionDecision', id: 'x', concepts: [], hero: 'BTN', spot: 'BTN-vs-CO', hand: [48, 44] })
    expect(info.bets.CO).toBe('2.5')
    expect(info.folded).toEqual(['UTG', 'HJ'])
    expect(info.pot).toBe(4)
    expect(handClassOf(48, 44)).toBe('AKs')
    expect(info.action).toBe(facingSpot('BTN-vs-CO').threeBet.has('AKs') ? 'raise' : 'call')
  })

  it('range-cells mixes hands in and out of range', () => {
    const rng = mulberry32(8)
    for (let i = 0; i < 50; i++) {
      const e = rangeCells(rng)
      const right = solve(e) as string[]
      expect(e.candidates).toHaveLength(6)
      expect(right.length).toBeGreaterThan(0)
      expect(right.length).toBeLessThan(6)
      expect(grade(e, []).correct).toBe(false)
      expect(grade(e, e.candidates).correct).toBe(false)
    }
  })

  it('domination quiz answers are plausible equities', () => {
    const rng = mulberry32(9)
    for (let i = 0; i < 5; i++) {
      const e = dominationQuiz(rng)
      const pct = Number(/About (\d+)%/.exec(e.options[e.answer].text!)![1])
      expect(pct).toBeGreaterThanOrEqual(20)
      expect(pct).toBeLessThanOrEqual(35)
    }
  })
})
