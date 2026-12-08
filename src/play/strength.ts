import { type Card, rankOf, remainingDeck, suitOf } from '../engine/cards'
import { scoreHand } from '../engine/evaluator'
import { ALL_HAND_CLASSES, comboCount, type HandClass, handClassInfo, handClassOf, TOTAL_COMBOS } from '../engine/ranges'
import type { Rng } from '../engine/rng'

/** Points for the highest card in Bill Chen's starting-hand formula. */
function chenHigh(rank: number): number {
  return rank === 14 ? 10 : rank === 13 ? 8 : rank === 12 ? 7 : rank === 11 ? 6 : rank / 2
}

/** Chen's quick preflop score (AA = 20 … 72o = -1). A simple, well-known heuristic. */
export function chenScore(hc: HandClass): number {
  const { high, low, pair, suited } = handClassInfo(hc)
  if (pair) return Math.max(5, Math.ceil(chenHigh(high) * 2))
  let score = chenHigh(high)
  if (suited) score += 2
  const gap = high - low - 1
  score -= gap === 0 ? 0 : gap === 1 ? 1 : gap === 2 ? 2 : gap === 3 ? 4 : 5
  if (gap <= 1 && high < 12) score += 1
  return Math.ceil(score)
}

/** Each hand class's percentile among all 1,326 starting hands (1 = the very best). */
const PERCENTILE: Map<HandClass, number> = (() => {
  const scored = ALL_HAND_CLASSES.map((hc) => ({ hc, s: chenScore(hc), n: comboCount(hc) }))
  const map = new Map<HandClass, number>()
  for (const { hc, s } of scored) {
    let below = 0
    let same = 0
    for (const o of scored) {
      if (o.s < s) below += o.n
      else if (o.s === s) same += o.n
    }
    map.set(hc, (below + same / 2) / TOTAL_COMBOS)
  }
  return map
})()

/** Preflop strength 0..1: the share of starting hands this one beats on Chen's scale. */
export const preflopStrength = (hole: readonly Card[]): number => PERCENTILE.get(handClassOf(hole[0], hole[1]))!

/** "Top 12%" style share for a hand: 1 − strength. */
export const topShare = (hole: readonly Card[]): number => 1 - preflopStrength(hole)

/**
 * Equity against one random hand, by Monte Carlo (opponent cards and the rest of the
 * board are dealt at random). Ties count half.
 */
export function equityVsRandom(hole: readonly Card[], board: readonly Card[], rng: Rng, iterations = 600): number {
  const deck = remainingDeck([...hole, ...board])
  const need = 5 - board.length
  const draw = 2 + need
  let score = 0
  const mine = [...hole, ...board]
  for (let i = 0; i < iterations; i++) {
    // Partial Fisher–Yates: the first `draw` cards become a random sample.
    for (let j = 0; j < draw; j++) {
      const k = j + Math.floor(rng() * (deck.length - j))
      ;[deck[j], deck[k]] = [deck[k], deck[j]]
    }
    const runout = deck.slice(2, draw)
    const a = scoreHand([...mine, ...runout])
    const b = scoreHand([deck[0], deck[1], ...board, ...runout])
    score += a > b ? 1 : a === b ? 0.5 : 0
  }
  return score / iterations
}

/** Short hand-class label, e.g. "K9o". */
export const handLabel = (hole: readonly Card[]): string => handClassOf(hole[0], hole[1])

/** True when the two hole cards share a suit or are within two ranks (playable "speculative" hands). */
export function isSpeculative(hole: readonly Card[]): boolean {
  return suitOf(hole[0]) === suitOf(hole[1]) || Math.abs(rankOf(hole[0]) - rankOf(hole[1])) <= 2
}
