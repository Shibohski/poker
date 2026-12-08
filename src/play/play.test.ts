import { describe, expect, it } from 'vitest'
import { parseCards } from '../engine/cards'
import { mulberry32 } from '../engine/rng'
import { botMove, BOTS } from './bot'
import { coachMove } from './coach'
import { act, BB, type HandState, legalActions, newHand, potTotal, START_STACK } from './holdem'
import { chenScore, equityVsRandom, preflopStrength } from './strength'

const chips = (s: HandState) => s.stacks[0] + s.stacks[1] + potTotal(s)

/** A hand with fixed hole cards (the rest of the deck stays shuffled). */
function rigged(hero: string, bot: string, board: string, button: 0 | 1 = 0): HandState {
  const s = newHand(mulberry32(1), button)
  const known = parseCards(`${hero} ${bot} ${board}`)
  const rest = s.deck.filter((c) => !known.includes(c) && !s.holes.flat().includes(c))
  const spare = s.holes.flat().filter((c) => !known.includes(c))
  return { ...s, holes: [parseCards(hero), parseCards(bot)], deck: [...parseCards(board), ...rest, ...spare] }
}

describe('heads-up hand engine', () => {
  it('posts blinds, button acts first preflop, big blind first after', () => {
    let s = newHand(mulberry32(3), 0)
    expect(s.committed).toEqual([5, 10])
    expect(s.toAct).toBe(0)
    expect(legalActions(s)).toMatchObject({ fold: true, check: false, call: 5, raiseKind: 'raise', minTo: 20, maxTo: START_STACK })
    s = act(s, { kind: 'call' })
    expect(s.toAct).toBe(1) // big blind's option
    expect(legalActions(s).check).toBe(true)
    s = act(s, { kind: 'check' })
    expect(s.street).toBe('flop')
    expect(s.board).toHaveLength(3)
    expect(s.pot).toBe(20)
    expect(s.toAct).toBe(1)
  })

  it('enforces minimum raises and re-opens action', () => {
    let s = newHand(mulberry32(4), 1)
    s = act(s, { kind: 'raise', to: 12 }) // too small: clamped to the 2bb minimum
    expect(s.committed[1]).toBe(20)
    s = act(s, { kind: 'raise', to: 60 })
    expect(legalActions(s).minTo).toBe(100) // 60 + the 40 raise
    s = act(s, { kind: 'call' })
    expect(s.street).toBe('flop')
    expect(s.pot).toBe(120)
  })

  it('a fold awards the pot and chips are conserved', () => {
    let s = newHand(mulberry32(5), 0)
    s = act(s, { kind: 'raise', to: 25 })
    s = act(s, { kind: 'fold' })
    expect(s.result).toMatchObject({ reason: 'fold', winners: [0], net: [10, -10] })
    expect(s.stacks[0] + s.stacks[1]).toBe(2 * START_STACK)
  })

  it('all-in preflop runs the board out to a showdown, ties split', () => {
    let s = rigged('As Kd', 'Ac Kh', '2c 7d 9s Jh 3c')
    s = act(s, { kind: 'raise', to: START_STACK })
    s = act(s, { kind: 'call' })
    expect(s.board).toHaveLength(5)
    expect(s.result).toMatchObject({ reason: 'showdown', winners: [0, 1], net: [0, 0] })
  })

  it('random legal play never loses chips and always ends', () => {
    const rng = mulberry32(99)
    for (let h = 0; h < 300; h++) {
      let s = newHand(rng, (h % 2) as 0 | 1)
      for (let steps = 0; !s.result; steps++) {
        expect(steps).toBeLessThan(60)
        const l = legalActions(s)
        const r = rng()
        s = act(s, r < 0.1 && l.fold ? { kind: 'fold' } : r < 0.55 || l.minTo === null ? { kind: 'call' } : { kind: 'raise', to: l.minTo + Math.floor(rng() * (l.maxTo! - l.minTo)) })
        expect(chips(s)).toBe(2 * START_STACK)
      }
      expect(s.result!.net[0] + s.result!.net[1]).toBe(0)
    }
  })
})

describe('hand strength', () => {
  it('Chen scores and percentiles order hands sensibly', () => {
    expect(chenScore('AA')).toBe(20)
    expect(chenScore('AKs')).toBe(12)
    expect(chenScore('T9s')).toBe(8)
    expect(chenScore('72o')).toBe(-1)
    const p = (t: string) => preflopStrength(parseCards(t))
    expect(p('Ah Ad')).toBeGreaterThan(0.99)
    expect(p('Ks Qs')).toBeGreaterThan(p('Kd 9c'))
    expect(p('7d 2c')).toBeLessThan(0.05)
  })

  it('equity vs a random hand is close to known values', () => {
    expect(equityVsRandom(parseCards('Ah Ad'), [], mulberry32(1), 4000)).toBeCloseTo(0.85, 1)
    expect(equityVsRandom(parseCards('7d 2c'), [], mulberry32(1), 4000)).toBeCloseTo(0.35, 1)
  })
})

describe('bots', () => {
  it('every style finishes hands against each other with legal moves', () => {
    const rng = mulberry32(7)
    for (const a of BOTS) {
      for (let h = 0; h < 20; h++) {
        let s = newHand(rng, (h % 2) as 0 | 1)
        while (!s.result) s = act(s, botMove(s, s.toAct === 0 ? a : BOTS[(h % 4)], rng))
        expect(s.stacks[0] + s.stacks[1]).toBe(2 * START_STACK)
      }
    }
  })

  it('the rock folds more hands on the button than the maniac', () => {
    const played = (id: string) => {
      const style = BOTS.find((b) => b.id === id)!
      const rng = mulberry32(8)
      let n = 0
      for (let h = 0; h < 300; h++) if (botMove(newHand(rng, 1), style, rng).kind !== 'fold') n++
      return n / 300
    }
    expect(played('pebble')).toBeLessThan(0.4)
    expect(played('blaze')).toBeGreaterThan(0.75)
  })
})

describe('coach', () => {
  const rng = () => mulberry32(5)
  it('preflop: folding a strong button hand is a mistake, folding trash is fine', () => {
    expect(coachMove(rigged('Kh 9d', '2c 3d', '4h 5h 6h 7h 8h'), { kind: 'fold' }, rng()).verdict).toBe('mistake')
    expect(coachMove(rigged('7d 2c', 'Kc 3d', '4h 5h 6h 9h 8h'), { kind: 'fold' }, rng()).verdict).toBe('good')
    expect(coachMove(rigged('Kh 9d', '2c 3d', '4h 5h 6h 7h 8h'), { kind: 'raise', to: 25 }, rng()).verdict).toBe('good')
  })

  it('preflop: calling a big raise with trash is a mistake', () => {
    let s = rigged('8d 3c', 'Ac Ad', '4h 5h 6h 7h 9h', 1)
    s = act(s, { kind: 'raise', to: 10 * BB })
    expect(coachMove(s, { kind: 'call' }, rng()).verdict).toBe('mistake')
  })

  it('postflop: folding the nuts to a small bet is a mistake; calling with nothing is too', () => {
    let s = rigged('Ah Kh', '2c 3d', 'Qh Jh Th 4s 5c', 1)
    s = act(act(s, { kind: 'call' }), { kind: 'check' }) // flop, hero (big blind) first
    s = act(s, { kind: 'check' })
    s = act(s, { kind: 'bet', to: 10 })
    expect(coachMove(s, { kind: 'fold' }, rng()).verdict).toBe('mistake')
    expect(coachMove(s, { kind: 'raise', to: 40 }, rng()).verdict).toBe('good')

    let t = rigged('7c 2d', 'Ac Ad', 'Kh Qs 9h 4s 5c', 1)
    t = act(act(t, { kind: 'call' }), { kind: 'check' })
    t = act(t, { kind: 'check' })
    t = act(t, { kind: 'bet', to: 20 })
    expect(coachMove(t, { kind: 'call' }, rng()).verdict).toBe('mistake')
    expect(coachMove(t, { kind: 'fold' }, rng()).verdict).toBe('good')
  })
})
