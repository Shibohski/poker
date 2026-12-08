import { type Card, prettyCards, remainingDeck } from '../engine/cards'
import { showdown } from '../engine/compare'
import { Category, CATEGORY_NAMES, categoryOf, evaluate, scoreHand } from '../engine/evaluator'
import { pick, type Rng, sample, shuffle } from '../engine/rng'
import type { BuildHand, HandVsHand, MultipleChoice, PickBestHand, SortItems } from '../content/schema'
import { dealCards, dealHandOfCategory } from './deal'

/** One-line reminder of what each category means, used in explanations. */
export const CATEGORY_HINTS: Record<Category, string> = {
  [Category.HighCard]: 'No pair, straight or flush: your highest card plays.',
  [Category.Pair]: 'Two cards of the same rank.',
  [Category.TwoPair]: 'Two different pairs.',
  [Category.ThreeOfAKind]: 'Three cards of the same rank (a "set" or "trips").',
  [Category.Straight]: 'Five ranks in a row, any suits. The ace can play high or low (A-2-3-4-5).',
  [Category.Flush]: 'Five cards of the same suit.',
  [Category.FullHouse]: 'Three of a kind plus a pair.',
  [Category.FourOfAKind]: 'All four cards of one rank ("quads").',
  [Category.StraightFlush]: 'A straight with all five cards of one suit.',
}

const ALL_CATEGORIES = Object.values(Category) as Category[]
const letters = ['A', 'B', 'C', 'D']

/** Up to 3 distractor categories, preferring neighbours on the ladder (harder to tell apart). */
function distractorCategories(correct: Category, rng: Rng): Category[] {
  // Draw random tie-break keys up front: calling rng() inside a sort comparator would make the
  // result depend on the JS engine's sort implementation (and break seed reproducibility).
  const near = ALL_CATEGORIES.filter((c) => c !== correct)
    .map((c) => ({ c, distance: Math.abs(c - correct), key: rng() }))
    .sort((a, b) => a.distance - b.distance || a.key - b.key)
    .map((x) => x.c)
  return shuffle(near.slice(0, 4), rng).slice(0, 3)
}

export interface NameTheHandParams {
  /** 5 = a made five-card hand; 7 = hole cards + board, name the best hand. */
  cards?: 5 | 7
  categories?: Category[]
}

export function nameTheHand(rng: Rng, params: NameTheHandParams = {}): MultipleChoice {
  const total = params.cards ?? 5
  const category = pick(params.categories ?? ALL_CATEGORIES, rng)
  const cards = dealHandOfCategory(category, rng, total)
  const options = shuffle([category, ...distractorCategories(category, rng)], rng)
  const result = evaluate(cards)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: total === 7 ? ['rankings.best5', 'rankings.identify'] : ['rankings.identify'],
    prompt: total === 7 ? "What's your best five-card hand?" : 'What hand is this?',
    cards: total === 7 ? cards.slice(0, 2) : cards,
    board: total === 7 ? cards.slice(2) : undefined,
    options: options.map((c) => ({ text: CATEGORY_NAMES[c] })),
    answer: options.indexOf(category),
    explanation: `${result.label}. ${CATEGORY_HINTS[category]}`,
  }
}

export function whichBeats(rng: Rng): MultipleChoice {
  const [a, b] = sample(ALL_CATEGORIES, 2, rng)
  const options = [a, b]
  const winner = Math.max(a, b) as Category
  const loser = Math.min(a, b) as Category
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['rankings.order'],
    prompt: 'Which hand is stronger?',
    options: options.map((c) => ({ text: CATEGORY_NAMES[c] })),
    answer: options.indexOf(winner),
    explanation: `${CATEGORY_NAMES[winner]} beats ${CATEGORY_NAMES[loser]}. Rarer hands rank higher.`,
  }
}

/** Drag four or five hand categories into order, strongest first. */
export function sortCategories(rng: Rng, params: { count?: number } = {}): SortItems {
  const picked = sample(ALL_CATEGORIES, params.count ?? 4, rng).sort((a, b) => b - a)
  return {
    kind: 'sort',
    id: '',
    concepts: ['rankings.order'],
    prompt: 'Sort these hands from strongest to weakest',
    items: picked.map((c) => CATEGORY_NAMES[c]),
    topLabel: 'Strongest',
    bottomLabel: 'Weakest',
    explanation: 'Straight Flush > Quads > Full House > Flush > Straight > Trips > Two Pair > Pair > High Card.',
  }
}

function describeShowdown(board: Card[], hands: Card[][]): string {
  const { results } = showdown(board, hands)
  return results.map((r, i) => `${letters[i]}: ${r.label}`).join(' · ')
}

export function pickBestHand(rng: Rng, params: { hands?: number } = {}): PickBestHand {
  const n = params.hands ?? 3
  for (;;) {
    const dealt = dealCards(5 + n * 2, rng)
    const board = dealt.slice(0, 5)
    const hands = Array.from({ length: n }, (_, i) => dealt.slice(5 + i * 2, 7 + i * 2))
    const { results, winners } = showdown(board, hands)
    const categories = new Set(results.map((r) => r.category))
    // Interesting: a unique winner, the winner made at least a pair, and not every hand is the same category.
    if (winners.length === 1 && results[winners[0]].category >= Category.Pair && categories.size >= 2) {
      return {
        kind: 'pickBestHand',
        id: '',
        concepts: ['rankings.best5', 'rankings.order'],
        prompt: 'Which hand wins at showdown?',
        board,
        hands,
        explanation: describeShowdown(board, hands),
      }
    }
  }
}

export type HandVsHandMode = 'any' | 'kicker' | 'split'

export function handVsHand(rng: Rng, params: { mode?: HandVsHandMode } = {}): HandVsHand {
  const mode = params.mode ?? 'any'
  for (let attempt = 0; ; attempt++) {
    let board: Card[]
    let hands: [Card[], Card[]]
    if (mode === 'kicker') {
      // Both players pair the same board card; kickers decide (or don't play at all).
      board = dealCards(5, rng)
      const target = pick(board, rng)
      const rest = remainingDeck(board)
      const sameRank = rest.filter((c) => c >> 2 === target >> 2)
      if (sameRank.length < 2) continue
      const [pa, pb] = sample(sameRank, 2, rng)
      const others = rest.filter((c) => c !== pa && c !== pb && c >> 2 !== target >> 2)
      const [ka, kb] = sample(others, 2, rng)
      hands = [shuffle([pa, ka], rng), shuffle([pb, kb], rng)]
    } else if (mode === 'split') {
      board = dealHandOfCategory(pick([Category.Straight, Category.Flush, Category.FullHouse, Category.TwoPair], rng), rng, 5)
      const h = dealCards(4, rng, board)
      hands = [h.slice(0, 2), h.slice(2)]
    } else {
      const d = dealCards(9, rng)
      board = d.slice(0, 5)
      hands = [d.slice(5, 7), d.slice(7, 9)]
    }
    const [a, b] = hands.map((h) => scoreHand([...h, ...board]))
    const ok =
      mode === 'kicker'
        ? categoryOf(a) === categoryOf(b) && ((a >> 16) & 15) === ((b >> 16) & 15) && categoryOf(a) <= Category.TwoPair
        : mode === 'split'
          ? a === b
          : categoryOf(a) >= Category.Pair && categoryOf(b) >= Category.Pair && a !== b
    if (!ok) continue
    return {
      kind: 'handVsHand',
      id: '',
      concepts: mode === 'kicker' ? ['rankings.kickers'] : mode === 'split' ? ['rankings.split'] : ['rankings.best5'],
      prompt: mode === 'split' ? 'Who wins this pot?' : 'Who wins at showdown?',
      board,
      hands,
      explanation: describeShowdown(board, hands),
    }
  }
}

export function buildHand(rng: Rng): BuildHand {
  const category = pick([Category.Pair, Category.TwoPair, Category.ThreeOfAKind, Category.Straight, Category.Flush, Category.FullHouse], rng)
  const cards = dealHandOfCategory(category, rng, 7)
  const result = evaluate(cards)
  return {
    kind: 'buildHand',
    id: '',
    concepts: ['rankings.best5'],
    prompt: 'Tap the five cards that make your best hand',
    hole: cards.slice(0, 2),
    board: cards.slice(2),
    explanation: `Best hand: ${result.label}. Any five cards can play: both hole cards, one, or none.`,
  }
}

/** Every possible two-card holding on this board, with its score. */
function allHoldings(board: Card[]): { hole: Card[]; score: number }[] {
  const deck = remainingDeck(board)
  const out: { hole: Card[]; score: number }[] = []
  for (let i = 0; i < deck.length; i++) {
    for (let j = i + 1; j < deck.length; j++) {
      out.push({ hole: [deck[i], deck[j]], score: scoreHand([deck[i], deck[j], ...board]) })
    }
  }
  return out
}

export function findTheNuts(rng: Rng, params: { boardSize?: 3 | 4 | 5 } = {}): MultipleChoice {
  const size = params.boardSize ?? (pick([3, 4, 5], rng) as 3 | 4 | 5)
  for (;;) {
    const board = dealCards(size, rng)
    const holdings = allHoldings(board)
    const nutScore = Math.max(...holdings.map((h) => h.score))
    const nutHolding = pick(
      holdings.filter((h) => h.score === nutScore),
      rng,
    )
    // Distractors: strong-but-not-best holdings with distinct scores (the tempting second-best hands).
    const distinctScores = [...new Set(holdings.map((h) => h.score))].sort((x, y) => y - x).slice(1, 12)
    if (distinctScores.length < 3) continue
    const distractors = sample(distinctScores, 3, rng).map((s) =>
      pick(
        holdings.filter((h) => h.score === s),
        rng,
      ),
    )
    const options = shuffle([nutHolding, ...distractors], rng)
    const label = evaluate([...nutHolding.hole, ...board]).label
    return {
      kind: 'multipleChoice',
      id: '',
      concepts: ['rankings.nuts'],
      prompt: 'Which hole cards make the nuts, the best possible hand?',
      board,
      options: options.map((h) => ({ cards: h.hole })),
      answer: options.indexOf(nutHolding),
      explanation: `${prettyCards(nutHolding.hole)} makes ${label}. Nothing beats it on this board.`,
    }
  }
}

