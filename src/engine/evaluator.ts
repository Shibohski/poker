import { ACE, type Card, rankName, rankOf, suitOf } from './cards'

/**
 * Hand evaluator for 5–7 cards.
 *
 * Every hand gets a single comparable integer score (higher wins, equal = split):
 *   score = category << 20 | r0 << 16 | r1 << 12 | r2 << 8 | r3 << 4 | r4
 * where r0..r4 are the tie-break ranks in significance order (e.g. Two Pair K-K-7-7-A
 * → [13, 7, 14]). Ranks fit in 4 bits (2..14).
 *
 * The 7-card evaluation works directly from rank/suit counts rather than trying all 21
 * five-card subsets. With ≤7 cards a flush can never coexist with quads or a full house
 * (it would need 8+ cards), so checking flushes first is safe.
 */

export const Category = {
  HighCard: 0,
  Pair: 1,
  TwoPair: 2,
  ThreeOfAKind: 3,
  Straight: 4,
  Flush: 5,
  FullHouse: 6,
  FourOfAKind: 7,
  StraightFlush: 8,
} as const
export type Category = (typeof Category)[keyof typeof Category]

export const CATEGORY_NAMES: Record<Category, string> = {
  [Category.HighCard]: 'High Card',
  [Category.Pair]: 'Pair',
  [Category.TwoPair]: 'Two Pair',
  [Category.ThreeOfAKind]: 'Three of a Kind',
  [Category.Straight]: 'Straight',
  [Category.Flush]: 'Flush',
  [Category.FullHouse]: 'Full House',
  [Category.FourOfAKind]: 'Four of a Kind',
  [Category.StraightFlush]: 'Straight Flush',
}

export interface HandResult {
  score: number
  category: Category
  /** e.g. "Full House, Kings full of Sevens" */
  label: string
  /** The five cards that make the hand, most significant first. */
  bestFive: Card[]
}

// Scratch buffers reused across calls (JS is single-threaded; evaluation never re-enters).
const rankCounts = new Int8Array(15)
const suitCounts = new Int8Array(4)
const suitMasks = new Int32Array(4)

function pack(category: Category, r0 = 0, r1 = 0, r2 = 0, r3 = 0, r4 = 0): number {
  return (category << 20) | (r0 << 16) | (r1 << 12) | (r2 << 8) | (r3 << 4) | r4
}

/** Highest straight in a rank bitmask (bit r set = rank r present), or 0. Ace also plays low. */
function straightHigh(mask: number): number {
  const m = mask & (1 << ACE) ? mask | 0b10 : mask
  for (let high = ACE; high >= 5; high--) {
    if (((m >> (high - 4)) & 0b11111) === 0b11111) return high
  }
  return 0
}

/** The top `n` ranks of a bitmask, highest first, skipping `exclude` ranks. */
function topRanks(mask: number, n: number, ex1 = 0, ex2 = 0): number[] {
  const out: number[] = []
  for (let r = ACE; r >= 2 && out.length < n; r--) {
    if (mask & (1 << r) && r !== ex1 && r !== ex2) out.push(r)
  }
  return out
}

/** Score 5, 6 or 7 cards. Hot path: no allocations except tiny arrays for kickers. */
export function scoreHand(cards: readonly Card[]): number {
  const n = cards.length
  if (n < 5 || n > 7) throw new Error(`scoreHand needs 5–7 cards, got ${n}`)
  rankCounts.fill(0)
  suitCounts.fill(0)
  suitMasks.fill(0)
  let mask = 0
  for (let i = 0; i < n; i++) {
    const c = cards[i]
    const r = (c >> 2) + 2
    const s = c & 3
    rankCounts[r]++
    suitCounts[s]++
    suitMasks[s] |= 1 << r
    mask |= 1 << r
  }

  for (let s = 0; s < 4; s++) {
    if (suitCounts[s] >= 5) {
      const sf = straightHigh(suitMasks[s])
      if (sf) return pack(Category.StraightFlush, sf)
      const [a, b, c, d, e] = topRanks(suitMasks[s], 5)
      return pack(Category.Flush, a, b, c, d, e)
    }
  }

  let quad = 0
  let trip1 = 0
  let trip2 = 0
  let pair1 = 0
  let pair2 = 0
  for (let r = ACE; r >= 2; r--) {
    const k = rankCounts[r]
    if (k === 4) quad = r
    else if (k === 3) {
      if (!trip1) trip1 = r
      else if (!trip2) trip2 = r
    } else if (k === 2) {
      if (!pair1) pair1 = r
      else if (!pair2) pair2 = r
    }
  }

  if (quad) return pack(Category.FourOfAKind, quad, topRanks(mask, 1, quad)[0])
  if (trip1 && (trip2 || pair1)) return pack(Category.FullHouse, trip1, Math.max(trip2, pair1))
  const st = straightHigh(mask)
  if (st) return pack(Category.Straight, st)
  if (trip1) {
    const [k1, k2] = topRanks(mask, 2, trip1)
    return pack(Category.ThreeOfAKind, trip1, k1, k2)
  }
  if (pair1 && pair2) return pack(Category.TwoPair, pair1, pair2, topRanks(mask, 1, pair1, pair2)[0])
  if (pair1) {
    const [k1, k2, k3] = topRanks(mask, 3, pair1)
    return pack(Category.Pair, pair1, k1, k2, k3)
  }
  const [a, b, c, d, e] = topRanks(mask, 5)
  return pack(Category.HighCard, a, b, c, d, e)
}

export const categoryOf = (score: number): Category => (score >> 20) as Category

/** Tie-break ranks encoded in a score (zeros trimmed). */
export function scoreRanks(score: number): number[] {
  const out = [(score >> 16) & 15, (score >> 12) & 15, (score >> 8) & 15, (score >> 4) & 15, score & 15]
  return out.filter((r) => r > 0)
}

export function describeScore(score: number): string {
  const cat = categoryOf(score)
  const [r0, r1] = scoreRanks(score)
  const one = (r: number) => rankName(r)
  const many = (r: number) => rankName(r, true)
  switch (cat) {
    case Category.StraightFlush:
      return r0 === ACE ? 'Royal Flush' : `Straight Flush, ${one(r0)} high`
    case Category.FourOfAKind:
      return `Four of a Kind, ${many(r0)}`
    case Category.FullHouse:
      return `Full House, ${many(r0)} full of ${many(r1)}`
    case Category.Flush:
      return `Flush, ${one(r0)} high`
    case Category.Straight:
      return `Straight, ${one(r0)} high`
    case Category.ThreeOfAKind:
      return `Three of a Kind, ${many(r0)}`
    case Category.TwoPair:
      return `Two Pair, ${many(r0)} and ${many(r1)}`
    case Category.Pair:
      return `Pair of ${many(r0)}`
    case Category.HighCard:
      return `High Card, ${one(r0)}`
  }
}

/** Ranks of a straight from its high card, highest first (wheel: 5,4,3,2,A). */
function straightRanks(high: number): number[] {
  return [0, 1, 2, 3, 4].map((i) => (high - i === 1 ? ACE : high - i))
}

/** Pick the actual five cards that realise `score` from `cards`. */
function pickBestFive(cards: readonly Card[], score: number): Card[] {
  const cat = categoryOf(score)
  const ranks = scoreRanks(score)
  const used = new Set<Card>()
  const take = (rank: number, count: number, suit?: number) => {
    const found: Card[] = []
    for (const c of cards) {
      if (found.length === count) break
      if (!used.has(c) && rankOf(c) === rank && (suit === undefined || suitOf(c) === suit)) {
        found.push(c)
        used.add(c)
      }
    }
    return found
  }
  const flushSuit = () => [0, 1, 2, 3].find((s) => cards.filter((c) => suitOf(c) === s).length >= 5)

  switch (cat) {
    case Category.StraightFlush: {
      const s = flushSuit()
      return straightRanks(ranks[0]).flatMap((r) => take(r, 1, s))
    }
    case Category.Flush: {
      const s = flushSuit()
      return ranks.flatMap((r) => take(r, 1, s))
    }
    case Category.Straight:
      return straightRanks(ranks[0]).flatMap((r) => take(r, 1))
    default: {
      const groups: Record<number, number[]> = {
        [Category.FourOfAKind]: [4, 1],
        [Category.FullHouse]: [3, 2],
        [Category.ThreeOfAKind]: [3, 1, 1],
        [Category.TwoPair]: [2, 2, 1],
        [Category.Pair]: [2, 1, 1, 1],
        [Category.HighCard]: [1, 1, 1, 1, 1],
      }
      return groups[cat].flatMap((count, i) => take(ranks[i], count))
    }
  }
}

/** Full evaluation with a readable label and the five cards that make the hand. */
export function evaluate(cards: readonly Card[]): HandResult {
  const score = scoreHand(cards)
  return { score, category: categoryOf(score), label: describeScore(score), bestFive: pickBestFive(cards, score) }
}
