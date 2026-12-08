import { assertNoDuplicates, type Card, remainingDeck } from './cards'
import { scoreHand } from './evaluator'
import { mulberry32, randomInt, type Rng } from './rng'

export interface PlayerEquity {
  /** Fraction of runouts this player wins outright. */
  win: number
  /** Fraction of runouts this player shares the pot. */
  tie: number
  /** Share of the pot on average: win + (tie shares). Sums to 1 across players. */
  equity: number
}

export interface EquityReport {
  players: PlayerEquity[]
  /** Runouts evaluated. */
  samples: number
  /** true = every runout enumerated; false = Monte Carlo estimate. */
  exact: boolean
}

export interface EquityOptions {
  /** Monte Carlo iterations when exact enumeration is too large (default 20 000). */
  iterations?: number
  rng?: Rng
  /** Extra cards known to be out of the deck (e.g. folded hands). */
  dead?: Card[]
  /** Enumerate exactly when the number of runouts is at most this (default 50 000). */
  exactLimit?: number
}

function choose(n: number, k: number): number {
  let r = 1
  for (let i = 0; i < k; i++) r = (r * (n - i)) / (i + 1)
  return Math.round(r)
}

/**
 * All-in equity for 2+ hole-card hands on a board of 0, 3, 4 or 5 cards.
 * Exact when the remaining runouts are few (flop/turn/river); Monte Carlo preflop.
 */
export function calculateEquity(
  holes: readonly (readonly Card[])[],
  board: readonly Card[] = [],
  { iterations = 20_000, rng = mulberry32(0x5eed), dead = [], exactLimit = 50_000 }: EquityOptions = {},
): EquityReport {
  if (holes.length < 2) throw new Error('Need at least two hands')
  if (holes.some((h) => h.length !== 2)) throw new Error('Each hand needs exactly two hole cards')
  if (board.length > 5 || board.length === 1 || board.length === 2) throw new Error('Board must have 0, 3, 4 or 5 cards')
  assertNoDuplicates([...holes.flat(), ...board, ...dead])

  const deck = remainingDeck([...holes.flat(), ...board, ...dead])
  const need = 5 - board.length
  const players = holes.length
  const wins = new Float64Array(players)
  const ties = new Float64Array(players)
  const shares = new Float64Array(players)

  // One 7-card buffer per player: [hole0, hole1, board0..board4]
  const hands = holes.map((h) => [h[0], h[1], ...board, ...new Array<number>(need).fill(0)])
  const scores = new Int32Array(players)

  const scoreRunout = (runout: readonly Card[]) => {
    let best = -1
    let count = 0
    for (let p = 0; p < players; p++) {
      const hand = hands[p]
      for (let i = 0; i < need; i++) hand[2 + board.length + i] = runout[i]
      const s = scoreHand(hand)
      scores[p] = s
      if (s > best) {
        best = s
        count = 1
      } else if (s === best) count++
    }
    for (let p = 0; p < players; p++) {
      if (scores[p] !== best) continue
      if (count === 1) wins[p]++
      else ties[p]++
      shares[p] += 1 / count
    }
  }

  const total = choose(deck.length, need)
  let samples = 0
  const exact = total <= exactLimit

  if (need === 0) {
    scoreRunout([])
    samples = 1
  } else if (exact) {
    // Iterate all k-combinations of the remaining deck.
    const idx = Array.from({ length: need }, (_, i) => i)
    const runout = new Array<Card>(need)
    for (;;) {
      for (let i = 0; i < need; i++) runout[i] = deck[idx[i]]
      scoreRunout(runout)
      samples++
      let i = need - 1
      while (i >= 0 && idx[i] === deck.length - need + i) i--
      if (i < 0) break
      idx[i]++
      for (let j = i + 1; j < need; j++) idx[j] = idx[j - 1] + 1
    }
  } else {
    const pool = deck.slice()
    for (; samples < iterations; samples++) {
      // Partial Fisher–Yates: the first `need` slots become a random runout.
      for (let i = 0; i < need; i++) {
        const j = i + randomInt(rng, pool.length - i)
        const t = pool[i]
        pool[i] = pool[j]
        pool[j] = t
      }
      scoreRunout(pool)
    }
  }

  return {
    samples,
    exact: exact || need === 0,
    players: Array.from({ length: players }, (_, p) => ({
      win: wins[p] / samples,
      tie: ties[p] / samples,
      equity: shares[p] / samples,
    })),
  }
}
