import { describe, expect, it } from 'vitest'
import { type Card, cardToString, parseCards } from './cards'
import { Category, evaluate, scoreHand } from './evaluator'
import { mulberry32, sample } from './rng'

const score = (s: string) => scoreHand(parseCards(s))
const label = (s: string) => evaluate(parseCards(s)).label

describe('evaluator: exhaustive 5-card check', () => {
  // Every one of the C(52,5) = 2,598,960 five-card hands, checked against the textbook counts.
  it('matches the known frequency of every category and 7,462 distinct hand values', () => {
    const counts = new Array(9).fill(0)
    let royals = 0
    const distinct = new Set<number>()
    const hand: Card[] = [0, 0, 0, 0, 0]
    for (let a = 0; a < 48; a++) {
      hand[0] = a
      for (let b = a + 1; b < 49; b++) {
        hand[1] = b
        for (let c = b + 1; c < 50; c++) {
          hand[2] = c
          for (let d = c + 1; d < 51; d++) {
            hand[3] = d
            for (let e = d + 1; e < 52; e++) {
              hand[4] = e
              const s = scoreHand(hand)
              counts[s >> 20]++
              distinct.add(s)
              if (s >> 20 === Category.StraightFlush && ((s >> 16) & 15) === 14) royals++
            }
          }
        }
      }
    }
    expect(counts).toEqual([1_302_540, 1_098_240, 123_552, 54_912, 10_200, 5_108, 3_744, 624, 40])
    expect(royals).toBe(4)
    expect(distinct.size).toBe(7_462)
  }, 60_000)
})

describe('evaluator: 7-card hands', () => {
  // Reference implementation: best score over all 21 five-card subsets.
  function bruteForce(cards: Card[]): number {
    let best = -1
    for (let skip1 = 0; skip1 < 7; skip1++) {
      for (let skip2 = skip1 + 1; skip2 < 7; skip2++) {
        best = Math.max(best, scoreHand(cards.filter((_, i) => i !== skip1 && i !== skip2)))
      }
    }
    return best
  }

  it('agrees with brute force best-of-21 on 30,000 random hands', () => {
    const rng = mulberry32(2024)
    const deck = Array.from({ length: 52 }, (_, i) => i)
    for (let i = 0; i < 30_000; i++) {
      const cards = sample(deck, 7, rng)
      const fast = scoreHand(cards)
      if (fast !== bruteForce(cards)) throw new Error(`Mismatch on ${cards.map(cardToString).join(' ')}`)
    }
  })

  it('6-card hands also work', () => {
    expect(label('As Ks Qs Js Ts 2d')).toBe('Royal Flush')
  })

  it('rejects too few or too many cards', () => {
    expect(() => scoreHand(parseCards('As Ks Qs Js'))).toThrow()
    expect(() => scoreHand(parseCards('As Ks Qs Js Ts 9s 8s 7s'))).toThrow()
  })
})

describe('evaluator: labels', () => {
  it.each([
    ['As Ks Qs Js Ts 2d 3c', 'Royal Flush'],
    ['9h 8h 7h 6h 5h Ac Ad', 'Straight Flush, Nine high'],
    ['5d 4d 3d 2d Ad Kd Kh', 'Straight Flush, Five high'],
    ['Kc Kd Kh Ks 7c 2d 3d', 'Four of a Kind, Kings'],
    ['Kc Kd Kh 7s 7c 2d 3d', 'Full House, Kings full of Sevens'],
    ['Kc Kd Kh 7s 7c 7d 3d', 'Full House, Kings full of Sevens'],
    ['Ah 9h 7h 4h 2h Kd Qc', 'Flush, Ace high'],
    ['Td 9c 8h 7s 6d 2c 2h', 'Straight, Ten high'],
    ['Ad 2c 3h 4s 5d Kc Kh', 'Straight, Five high'],
    ['Qd Qc Qh 7s 4d 2c 9h', 'Three of a Kind, Queens'],
    ['Kd Kc 7h 7s Ad 2c 3h', 'Two Pair, Kings and Sevens'],
    ['Jd Jc 7h 5s Ad 2c 3h', 'Pair of Jacks'],
    ['Ad Jc 9h 7s 4d 3c 2h', 'High Card, Ace'],
  ])('%s → %s', (cards, expected) => {
    expect(label(cards)).toBe(expected)
  })
})

describe('evaluator: comparisons', () => {
  it.each([
    // [winner, loser, why]
    ['As Ks Qs Js Ts', '9s 8s 7s 6s 5s', 'royal beats straight flush'],
    ['6h 5d 4c 3s 2d', 'Ah 2d 3c 4s 5d', 'six-high straight beats the wheel'],
    ['Ah Kh 9h 4h 2h', 'Ad Kd 9d 4d 2c', 'flush beats ace-high'],
    ['Ah Ad Kc Ks 2d', 'Ah Ad Qc Qs Kd', 'higher second pair wins'],
    ['Ah Ad Kc Ks 3d', 'Ac As Kh Kd 2d', 'two pair: kicker decides'],
    ['Qh Qd 9c 7s 3d', 'Qc Qs 9h 7d 2d', 'pair: fourth kicker decides'],
    ['3h 3d 3c 2s 2d', 'Ah Ad Ac Ks Qd', 'any full house beats any trips'],
    ['2h 2d 2c 2s 3d', 'Ah Ad Ac Ks Kd', 'any quads beat any full house'],
  ])('%s beats %s (%s)', (a, b) => {
    expect(score(a)).toBeGreaterThan(score(b))
  })

  it('identical ranks in different suits tie', () => {
    expect(score('Ah Kd 9c 7s 3d')).toBe(score('Ad Kc 9h 7d 3s'))
  })

  it('a sixth and seventh card never matter beyond the best five', () => {
    // Board plays: both players hold low cards below the board's broadway straight.
    expect(score('Ah Kd Qc Js Td 2c 3d')).toBe(score('Ah Kd Qc Js Td 4c 5h'))
  })
})

describe('evaluator: bestFive', () => {
  it('returns five of the input cards that score the same as the whole hand', () => {
    const rng = mulberry32(99)
    const deck = Array.from({ length: 52 }, (_, i) => i)
    for (let i = 0; i < 5_000; i++) {
      const cards = sample(deck, 7, rng)
      const r = evaluate(cards)
      expect(r.bestFive).toHaveLength(5)
      expect(new Set(r.bestFive).size).toBe(5)
      for (const c of r.bestFive) expect(cards).toContain(c)
      expect(scoreHand(r.bestFive)).toBe(r.score)
    }
  })

  it('orders the made hand first, then kickers', () => {
    const r = evaluate(parseCards('2c Kd 7h Ks 7d Ac 3h'))
    expect(r.bestFive.map(cardToString)).toEqual(['Kd', 'Ks', '7h', '7d', 'Ac'])
  })

  it('lists the wheel as 5-4-3-2-A', () => {
    const r = evaluate(parseCards('Ad 2c 3h 4s 5d Kc Qh'))
    expect(r.bestFive.map(cardToString)).toEqual(['5d', '4s', '3h', '2c', 'Ad'])
  })
})

describe('evaluator: speed', () => {
  it('scores at least 300k seven-card hands per second', () => {
    const rng = mulberry32(5)
    const deck = Array.from({ length: 52 }, (_, i) => i)
    const hands = Array.from({ length: 2_000 }, () => sample(deck, 7, rng))
    const start = performance.now()
    let n = 0
    let checksum = 0 // keeps the work observable so it can't be optimised away
    while (n < 300_000) {
      for (const h of hands) checksum ^= scoreHand(h)
      n += hands.length
    }
    const seconds = (performance.now() - start) / 1000
    expect(checksum).not.toBeNaN()
    expect(seconds).toBeLessThan(1)
  })
})
