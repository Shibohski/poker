import { type Card, prettyCards, rankName, rankOf, remainingDeck, suitOf } from '../engine/cards'
import { pick, type Rng, sample, shuffle } from '../engine/rng'
import type { MultipleChoice } from '../content/schema'

/** Unit 5: reading the flop and naming your hand. Every answer comes from the cards. */

export type Texture = 'dry' | 'wet' | 'paired' | 'monotone'

/** Ranks including the ace as a 1 for wheel straights. */
function straightRanks(cards: readonly Card[]): Set<number> {
  const ranks = new Set(cards.map(rankOf))
  if (ranks.has(14)) ranks.add(1)
  return ranks
}

/** Most ranks from `cards` inside any five-rank window (5 = a straight, 4 = a straight draw). */
export function straightness(cards: readonly Card[]): number {
  const ranks = straightRanks(cards)
  let best = 0
  for (let low = 1; low <= 10; low++) {
    let n = 0
    for (let r = low; r < low + 5; r++) if (ranks.has(r)) n++
    best = Math.max(best, n)
  }
  return best
}

const maxSuitCount = (cards: readonly Card[]) => Math.max(...[0, 1, 2, 3].map((s) => cards.filter((c) => suitOf(c) === s).length))

/**
 * Clean texture classes only (anything in between returns null):
 *   monotone – one suit, unpaired          paired – a pair on a rainbow flop
 *   wet      – two-tone and connected      dry    – rainbow, unpaired, unconnected
 * "Connected" means all three ranks fit in a five-rank window, so a straight is possible.
 */
export function flopTexture(board: readonly Card[]): Texture | null {
  const paired = new Set(board.map(rankOf)).size < 3
  const suits = maxSuitCount(board)
  const connected = straightness(board) === 3
  if (suits === 3 && !paired) return 'monotone'
  if (paired) return suits === 1 ? 'paired' : null
  if (suits === 2 && connected) return 'wet'
  if (suits === 1 && !connected) return 'dry'
  return null
}

const TEXTURE_TEXT: Record<Texture, string> = {
  dry: 'Dry: no flush or straight draws',
  wet: 'Wet: flush and straight draws possible',
  paired: 'Paired board',
  monotone: 'Monotone: all one suit',
}

const TEXTURE_WHY: Record<Texture, string> = {
  dry: 'Three suits and no straight possible: few draws. Small c-bets work well because few hands connect.',
  wet: 'Two of a suit and connected ranks: lots of draws. Bet bigger to charge them, or check more often.',
  paired: 'A pair on the board makes trips rare, so few hands connect. Small bets work well here.',
  monotone: 'All one suit: anyone holding one card of that suit has a draw, and flushes are possible. Proceed carefully.',
}

export function boardTexture(rng: Rng): MultipleChoice {
  const target = pick<Texture>(['dry', 'wet', 'paired', 'monotone'], rng)
  let board: Card[]
  do board = sample(remainingDeck([]), 3, rng)
  while (flopTexture(board) !== target)
  const order = shuffle<Texture>(['dry', 'wet', 'paired', 'monotone'], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['postflop.texture'],
    prompt: 'How would you describe this flop?',
    board,
    options: order.map((t) => ({ text: TEXTURE_TEXT[t] })),
    answer: order.indexOf(target),
    explanation: TEXTURE_WHY[target],
  }
}

export type MadeHand = 'set' | 'twoPair' | 'overpair' | 'topPair' | 'weakPair' | 'flushDraw' | 'nothing'

export const MADE_HAND_TEXT: Record<MadeHand, string> = {
  set: 'A set',
  twoPair: 'Two pair',
  overpair: 'An overpair',
  topPair: 'Top pair',
  weakPair: 'Middle or bottom pair',
  flushDraw: 'A flush draw',
  nothing: 'Nothing: no pair, no draw',
}

/**
 * Name the hero's hand on an unpaired flop. Returns null for mixed or awkward hands
 * (straight draws, pair + draw, underpairs, made straights/flushes) so every question
 * has exactly one right answer.
 */
export function classifyFlop(hole: readonly Card[], board: readonly Card[]): MadeHand | null {
  const b = board.map(rankOf)
  if (new Set(b).size < 3) return null
  const all = [...hole, ...board]
  if (straightness(all) >= 4) return null
  const suits = maxSuitCount(all)
  if (suits >= 5) return null
  const heroSuitDraw = suits === 4 && hole.some((c) => all.filter((x) => suitOf(x) === suitOf(c)).length === 4)
  if (suits === 4 && !heroSuitDraw) return null
  const [h1, h2] = hole.map(rankOf)
  const top = Math.max(...b)
  let made: MadeHand | null
  if (h1 === h2) made = b.includes(h1) ? 'set' : h1 > top ? 'overpair' : null
  else if (b.includes(h1) && b.includes(h2)) made = 'twoPair'
  else if (b.includes(h1) || b.includes(h2)) made = b.includes(h1) ? (h1 === top ? 'topPair' : 'weakPair') : h2 === top ? 'topPair' : 'weakPair'
  else made = 'nothing'
  if (made === null) return null
  if (heroSuitDraw) return made === 'nothing' ? 'flushDraw' : null
  return made
}

function explainMade(kind: MadeHand, hole: readonly Card[], board: readonly Card[]): string {
  const top = Math.max(...board.map(rankOf))
  const [h1, h2] = hole.map(rankOf)
  const hit = board.map(rankOf).includes(h1) ? h1 : h2
  switch (kind) {
    case 'set':
      return `Your pocket ${rankName(h1, true).toLowerCase()} match a card on the board: three of a kind with a pair in your hand, which is very strong and well hidden.`
    case 'twoPair':
      return 'Both of your cards pair the board: two pair.'
    case 'overpair':
      return `A pocket pair higher than every board card (${rankName(top).toLowerCase()} high): an overpair.`
    case 'topPair':
      return `Your ${rankName(hit).toLowerCase()} pairs the highest card on the board: top pair.`
    case 'weakPair':
      return `Your ${rankName(hit).toLowerCase()} pairs a lower board card: middle or bottom pair, a weaker made hand.`
    case 'flushDraw':
      return 'No pair yet, but four cards of one suit: one more makes a flush.'
    default:
      return 'No pair and no draw. Your hand needs help, or a bluff, to win.'
  }
}

export function madeHandQuiz(rng: Rng): MultipleChoice {
  const target = pick<MadeHand>(['set', 'twoPair', 'overpair', 'topPair', 'weakPair', 'flushDraw', 'nothing'], rng)
  let hole: Card[]
  let board: Card[]
  for (;;) {
    const d = sample(remainingDeck([]), 5, rng)
    hole = d.slice(0, 2)
    board = d.slice(2)
    // Pocket pairs are rare at random: force one for the pair targets.
    if (target === 'set' || target === 'overpair') {
      const pair = remainingDeck(board).filter((c) => (target === 'set' ? board.some((x) => rankOf(x) === rankOf(c)) : rankOf(c) > Math.max(...board.map(rankOf))))
      const first = pair.length ? pick(pair, rng) : undefined
      const mate = first === undefined ? [] : remainingDeck([...board, first]).filter((c) => rankOf(c) === rankOf(first))
      if (first === undefined || !mate.length) continue
      hole = [first, pick(mate, rng)]
    }
    if (classifyFlop(hole, board) === target) break
  }
  const others = shuffle(
    (Object.keys(MADE_HAND_TEXT) as MadeHand[]).filter((k) => k !== target),
    rng,
  ).slice(0, 3)
  const order = shuffle([target, ...others], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['postflop.madeHand'],
    prompt: 'What do you have on this flop?',
    cards: hole,
    board,
    options: order.map((k) => ({ text: MADE_HAND_TEXT[k] })),
    answer: order.indexOf(target),
    explanation: `${prettyCards(hole)} on ${prettyCards(board)}. ${explainMade(target, hole, board)}`,
  }
}
