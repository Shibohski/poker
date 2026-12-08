import { type Card, cardName, makeCard, rankOf, remainingDeck, type Suit, suitOf } from '../engine/cards'
import { pick, type Rng, sample, shuffle } from '../engine/rng'
import type { MultipleChoice } from '../content/schema'

/** Unit 6: the arithmetic of bluffing, and blockers. */

const SIZES: [fraction: number, name: string][] = [
  [1 / 3, 'a third of the pot'],
  [1 / 2, 'half the pot'],
  [2 / 3, 'two thirds of the pot'],
  [3 / 4, 'three quarters of the pot'],
  [1, 'the size of the pot'],
  [3 / 2, '1.5× the pot'],
]

/** How often a pure bluff must work to break even: bet ÷ (pot + bet). */
export const bluffBreakeven = (pot: number, bet: number): number => bet / (pot + bet)

const pct = (x: number) => Math.round(x * 100)

function spot(rng: Rng) {
  const [fraction, name] = pick(SIZES, rng)
  for (;;) {
    const pot = 6 + 2 * Math.floor(rng() * 18)
    const bet = pot * fraction
    // Keep the numbers whole so the maths is doable in your head.
    if (Number.isInteger(bet)) return { pot, bet, name }
  }
}

export function breakevenQuiz(rng: Rng): MultipleChoice {
  const { pot, bet, name } = spot(rng)
  const right = pct(bluffBreakeven(pot, bet))
  const wrong = [pct(bet / pot), pct(bet / (pot + 2 * bet)), 50, right + 10, right - 10].filter((x) => x > 0 && x < 100 && x !== right)
  const values = shuffle([right, ...shuffle([...new Set(wrong)], rng).slice(0, 3)], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['bluff.breakeven'],
    prompt: `The pot is ${pot}bb and you bluff ${bet}bb (${name}). How often must they fold for the bluff to break even?`,
    options: values.map((v) => ({ text: `${v}%` })),
    answer: values.indexOf(right),
    explanation: `You risk ${bet} to win ${pot}: ${bet} ÷ (${pot} + ${bet}) = ${right}%. If they fold more often than that, the bluff makes chips even when it never wins at showdown.`,
  }
}

/** A pure bluff (no showdown value): profitable when they fold more often than the break-even. */
export function bluffOrGiveUp(rng: Rng): MultipleChoice {
  for (;;) {
    const { pot, bet, name } = spot(rng)
    const need = pct(bluffBreakeven(pot, bet))
    const folds = 10 + 5 * Math.floor(rng() * 15)
    if (Math.abs(folds - need) < 8) continue
    const profitable = folds > need
    return {
      kind: 'multipleChoice',
      id: '',
      concepts: ['bluff.selection'],
      prompt: `River. You missed your draw and can't win at showdown. The pot is ${pot}bb. Your opponent folds about ${folds}% of the time to a ${bet}bb bet (${name}). Bluff or give up?`,
      options: [{ text: 'Bluff' }, { text: 'Check and give up' }],
      answer: profitable ? 0 : 1,
      explanation: `The bluff needs folds ${need}% of the time (${bet} ÷ ${pot + bet}). They fold ${folds}%, so ${profitable ? 'bluffing makes chips in the long run' : 'the bluff loses chips: save them'}.`,
    }
  }
}

/**
 * "Which hand blocks the nut flush?" Three of one suit on the turn; the nut-flush card is the
 * highest card of that suit not on the board. Exactly one option holds it.
 */
export function nutBlocker(rng: Rng): MultipleChoice {
  for (;;) {
    const suit = Math.floor(rng() * 4) as Suit
    const ofSuit = remainingDeck([]).filter((c) => suitOf(c) === suit)
    const flush = sample(ofSuit, 3, rng)
    const offSuit = remainingDeck([]).filter((c) => suitOf(c) !== suit)
    const board = shuffle([...flush, ...sample(offSuit, 1, rng)], rng)
    const nut = Math.max(...ofSuit.filter((c) => !board.includes(c)).map(rankOf))
    const nutCard = makeCard(nut, suit)
    const lowSuited = ofSuit.filter((c) => !board.includes(c) && rankOf(c) < nut - 2)
    if (!lowSuited.length) continue
    const pool = offSuit.filter((c) => !board.includes(c))
    const picks = sample(pool, 4, rng)
    const hands: Card[][] = [
      [nutCard, picks[0]],
      [pick(lowSuited, rng), picks[1]],
      [picks[2], picks[3]],
    ]
    const fourth = sample(
      pool.filter((c) => !picks.includes(c)),
      2,
      rng,
    )
    hands.push(fourth)
    const order = shuffle([0, 1, 2, 3], rng)
    return {
      kind: 'multipleChoice',
      id: '',
      concepts: ['bluff.blockers'],
      prompt: 'Three cards of one suit are on the board. Which hand blocks the nut flush?',
      board,
      options: order.map((i) => ({ cards: hands[i] })),
      answer: order.indexOf(0),
      explanation: `The ${cardName(nutCard)} is the highest card of that suit still unseen. Holding it means nobody else can have the nut flush, which makes it a good card to bluff with.`,
    }
  }
}
