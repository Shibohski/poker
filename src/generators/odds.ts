import { type Card, makeCard, prettyCards, remainingDeck, type Suit, suitOf } from '../engine/cards'
import { calculateEquity } from '../engine/equity'
import { scoreHand } from '../engine/evaluator'
import { pick, type Rng, sample, shuffle } from '../engine/rng'
import type { MultipleChoice } from '../content/schema'

/**
 * Unit 4: outs, the rule of 2 and 4, pot odds, and call-or-fold.
 * In these drills the opponent's hand is face up, so outs and equity are exact
 * (the engine counts them) rather than guessed.
 */

export interface DrawSpot {
  hero: Card[]
  villain: Card[]
  board: Card[]
  /** Next cards that put the hero ahead. */
  outs: Card[]
}

/** Deal a spot where the hero is behind but drawing (4–15 outs). `flush` biases toward flush draws. */
export function drawSpot(rng: Rng, boardSize: 3 | 4, flush = false): DrawSpot {
  for (;;) {
    let hero: Card[]
    let board: Card[]
    if (flush) {
      const suit = Math.floor(rng() * 4) as Suit
      const suited = sample(
        Array.from({ length: 13 }, (_, r) => makeCard(r + 2, suit)),
        4,
        rng,
      )
      hero = suited.slice(0, 2)
      const others = remainingDeck([]).filter((c) => suitOf(c) !== suit)
      board = shuffle([...suited.slice(2), ...sample(others, boardSize - 2, rng)], rng)
    } else {
      const d = sample(remainingDeck([]), 2 + boardSize, rng)
      hero = d.slice(0, 2)
      board = d.slice(2)
    }
    const villain = sample(remainingDeck([...hero, ...board]), 2, rng)
    if (scoreHand([...hero, ...board]) >= scoreHand([...villain, ...board])) continue
    const outs = remainingDeck([...hero, ...villain, ...board]).filter(
      (c) => scoreHand([...hero, ...board, c]) > scoreHand([...villain, ...board, c]),
    )
    if (outs.length >= 4 && outs.length <= 15) return { hero, villain, board, outs }
  }
}

const unique = (xs: number[]) => [...new Set(xs)]

function numberOptions(right: number, candidates: number[], rng: Rng, suffix = ''): { options: { text: string }[]; answer: number } {
  const wrong = unique(candidates.filter((x) => x !== right && x > 0))
  const values = shuffle([right, ...sample(wrong, Math.min(3, wrong.length), rng)], rng)
  return { options: values.map((v) => ({ text: `${v}${suffix}` })), answer: values.indexOf(right) }
}

export function countOuts(rng: Rng, params: { boardSize?: 3 | 4 } = {}): MultipleChoice {
  const boardSize = params.boardSize ?? (rng() < 0.5 ? 3 : 4)
  const s = drawSpot(rng, boardSize, rng() < 0.5)
  const n = s.outs.length
  const { options, answer } = numberOptions(n, [n - 2, n - 1, n + 1, n + 2, n + 3, 9, 8, 4], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['odds.outs'],
    prompt: `Your opponent shows their hand. How many outs do you have on the ${boardSize === 3 ? 'turn' : 'river'}?`,
    cards: s.hero,
    villain: s.villain,
    board: s.board,
    options,
    answer,
    explanation: `${n} cards put you ahead: ${prettyCards(s.outs)}. Cards that also help your opponent don't count.`,
  }
}

/** Exact chance to hit one of `outs` with one (turn) or two (flop) cards to come. */
export function hitChance(outs: number, cardsToCome: 1 | 2): number {
  if (cardsToCome === 1) return outs / 46
  return 1 - ((47 - outs) / 47) * ((46 - outs) / 46)
}

export function ruleOf24(rng: Rng): MultipleChoice {
  const outs = pick([4, 6, 8, 9, 12, 15], rng)
  const flop = rng() < 0.5
  const right = outs * (flop ? 4 : 2)
  const { options, answer } = numberOptions(right, [outs * (flop ? 2 : 4), outs * 3, outs + 10, right + 10, right - 6], rng, '%')
  const exact = Math.round(hitChance(outs, flop ? 2 : 1) * 100)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['odds.rule24'],
    prompt: `You have ${outs} outs on the ${flop ? 'flop, with the turn and river to come' : 'turn, with only the river to come'}. Roughly how often do you hit?`,
    options,
    answer,
    explanation: `${flop ? 'Two cards to come: outs × 4' : 'One card to come: outs × 2'} = ${right}%. The exact figure is ${exact}%.`,
  }
}

const BET_FRACTIONS: [number, string][] = [
  [1 / 3, 'a third of the pot'],
  [1 / 2, 'half the pot'],
  [2 / 3, 'two thirds of the pot'],
  [3 / 4, 'three quarters of the pot'],
  [1, 'the size of the pot'],
]

/** Equity needed to call: call / (pot after your call). */
export const requiredEquity = (pot: number, bet: number): number => bet / (pot + 2 * bet)

export function potOdds(rng: Rng): MultipleChoice {
  const pot = pick([6, 8, 10, 12, 18, 24], rng)
  const [frac, words] = pick(BET_FRACTIONS, rng)
  const bet = Math.round(pot * frac * 2) / 2
  const right = Math.round(requiredEquity(pot, bet) * 100)
  const { options, answer } = numberOptions(right, [Math.round((bet / pot) * 100), Math.round((bet / (pot + bet)) * 100), right + 10, right - 8], rng, '%')
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['odds.potOdds'],
    prompt: `The pot is ${pot}bb and your opponent bets ${bet}bb (${words}). How much equity do you need to call?`,
    options,
    answer,
    explanation: `You call ${bet} to win a final pot of ${pot} + ${bet} + ${bet} = ${pot + 2 * bet}bb. ${bet} ÷ ${pot + 2 * bet} ≈ ${right}%.`,
  }
}

export function callOrFold(rng: Rng): MultipleChoice {
  for (;;) {
    const s = drawSpot(rng, 4, rng() < 0.4)
    const pot = pick([8, 10, 12, 16, 20], rng)
    const [frac] = pick(BET_FRACTIONS, rng)
    const bet = Math.round(pot * frac * 2) / 2
    const need = requiredEquity(pot, bet)
    const eq = calculateEquity([s.hero, s.villain], s.board).players[0].equity
    // Skip coin-flip decisions: the lesson should have a clear right answer.
    if (Math.abs(eq - need) < 0.04) continue
    const call = eq > need
    const pct = (x: number) => `${Math.round(x * 100)}%`
    return {
      kind: 'multipleChoice',
      id: '',
      concepts: ['odds.callFold', 'odds.potOdds', 'odds.outs'],
      prompt: `Pot ${pot}bb. Your opponent bets ${bet}bb on the turn. Call or fold?`,
      cards: s.hero,
      villain: s.villain,
      board: s.board,
      options: [{ text: 'Fold' }, { text: 'Call' }],
      answer: call ? 1 : 0,
      explanation: `${s.outs.length} outs of 44 unseen cards ≈ ${pct(eq)} equity. Calling needs ${pct(need)} (${bet} ÷ ${pot + 2 * bet}). ${call ? 'Equity beats the price: call.' : 'The price is too high: fold.'}`,
    }
  }
}
