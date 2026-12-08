import { ACE, type Card, makeCard, remainingDeck, type Suit } from '../engine/cards'
import { Category, categoryOf, scoreHand } from '../engine/evaluator'
import { randomInt, type Rng, sample } from '../engine/rng'

const ALL_RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14]
const SUITS: Suit[] = [0, 1, 2, 3]

const randomSuit = (rng: Rng) => randomInt(rng, 4) as Suit
const ranksExcept = (exclude: number[]) => ALL_RANKS.filter((r) => !exclude.includes(r))
const straightRanks = (high: number) => [0, 1, 2, 3, 4].map((i) => (high - i === 1 ? ACE : high - i))

/** A five-card hand that is *probably* of the category (verified by the caller). */
function construct5(category: Category, rng: Rng): Card[] {
  switch (category) {
    case Category.StraightFlush: {
      const s = randomSuit(rng)
      return straightRanks(5 + randomInt(rng, 9)).map((r) => makeCard(r, s)) // 5..13 high: no royals
    }
    case Category.FourOfAKind: {
      const [q, k] = sample(ALL_RANKS, 2, rng)
      return [...SUITS.map((s) => makeCard(q, s)), makeCard(k, randomSuit(rng))]
    }
    case Category.FullHouse: {
      const [t, p] = sample(ALL_RANKS, 2, rng)
      return [...sample(SUITS, 3, rng).map((s) => makeCard(t, s)), ...sample(SUITS, 2, rng).map((s) => makeCard(p, s))]
    }
    case Category.Flush: {
      const s = randomSuit(rng)
      return sample(ALL_RANKS, 5, rng).map((r) => makeCard(r, s))
    }
    case Category.Straight:
      return straightRanks(5 + randomInt(rng, 10)).map((r) => makeCard(r, randomSuit(rng)))
    case Category.ThreeOfAKind: {
      const t = ALL_RANKS[randomInt(rng, 13)]
      const kickers = sample(ranksExcept([t]), 2, rng)
      return [...sample(SUITS, 3, rng).map((s) => makeCard(t, s)), ...kickers.map((r) => makeCard(r, randomSuit(rng)))]
    }
    case Category.TwoPair: {
      const [p1, p2, k] = sample(ALL_RANKS, 3, rng)
      return [
        ...sample(SUITS, 2, rng).map((s) => makeCard(p1, s)),
        ...sample(SUITS, 2, rng).map((s) => makeCard(p2, s)),
        makeCard(k, randomSuit(rng)),
      ]
    }
    case Category.Pair: {
      const [p, ...kickers] = sample(ALL_RANKS, 4, rng)
      return [...sample(SUITS, 2, rng).map((s) => makeCard(p, s)), ...kickers.map((r) => makeCard(r, randomSuit(rng)))]
    }
    case Category.HighCard:
      return sample(ALL_RANKS, 5, rng).map((r) => makeCard(r, randomSuit(rng)))
  }
}

/**
 * Deal `total` (5–7) cards whose best hand is exactly `category`, in random order.
 * Constructs a likely five-card hand, adds random extras, and verifies with the evaluator.
 */
export function dealHandOfCategory(category: Category, rng: Rng, total = 5): Card[] {
  for (let attempt = 0; attempt < 5000; attempt++) {
    const base = construct5(category, rng)
    if (new Set(base).size !== 5) continue
    const extras = sample(remainingDeck(base), total - 5, rng)
    const cards = sample([...base, ...extras], total, rng) // shuffle
    const score = scoreHand(cards)
    if (categoryOf(score) === category && !(category === Category.StraightFlush && ((score >> 16) & 15) === ACE)) return cards
  }
  throw new Error(`Could not deal a ${category} hand`)
}

/** Deal `n` random cards not in `dead`. */
export function dealCards(n: number, rng: Rng, dead: readonly Card[] = []): Card[] {
  return sample(remainingDeck(dead), n, rng)
}
