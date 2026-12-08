import { type Rng, shuffle } from '../engine/rng'
import type { MultipleChoice } from '../content/schema'

/** Unit 8: buy-ins and the 20-buy-in guideline, in play chips. A buy-in is 100 big blinds. */

export const STAKES: [small: number, big: number][] = [
  [1, 2],
  [2, 5],
  [5, 10],
  [10, 20],
  [25, 50],
  [50, 100],
]

export const BUY_INS_NEEDED = 20
export const buyIn = (big: number) => 100 * big
const fmt = (n: number) => n.toLocaleString('en-US')
const stakeText = ([s, b]: [number, number]) => `${s}/${b}`

export function buyInCount(rng: Rng): MultipleChoice {
  const [s, b] = STAKES[Math.floor(rng() * STAKES.length)]
  const n = 5 * (1 + Math.floor(rng() * 10))
  const roll = n * buyIn(b)
  const wrong = [...new Set([n * 2, Math.round(n / 2), n + 10, n * 5, Math.round(roll / b / 10)])].filter((x) => x > 0 && x !== n)
  const values = shuffle([n, ...shuffle(wrong, rng).slice(0, 3)], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['mind.bankroll'],
    prompt: `Your practice bankroll is ${fmt(roll)} chips. At ${s}/${b} blinds a 100bb buy-in is ${fmt(buyIn(b))}. How many buy-ins do you have?`,
    options: values.map((v) => ({ text: String(v) })),
    answer: values.indexOf(n),
    explanation: `${fmt(roll)} ÷ ${fmt(buyIn(b))} = ${n} buy-ins.`,
  }
}

/** Highest stakes where the bankroll covers 20 buy-ins (index into STAKES, or -1). */
export function highestStake(roll: number): number {
  let best = -1
  STAKES.forEach(([, b], i) => {
    if (roll >= BUY_INS_NEEDED * buyIn(b)) best = i
  })
  return best
}

export function stakeForRoll(rng: Rng): MultipleChoice {
  const k = Math.floor(rng() * (STAKES.length - 1))
  const lo = BUY_INS_NEEDED * buyIn(STAKES[k][1])
  const hi = BUY_INS_NEEDED * buyIn(STAKES[k + 1][1])
  const roll = lo + 500 * Math.floor((rng() * (hi - lo)) / 500)
  const first = Math.max(0, Math.min(k - 1, STAKES.length - 4))
  const shown = STAKES.slice(first, first + 4)
  const answerStake = STAKES[highestStake(roll)]
  const next = STAKES[k + 1]
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['mind.bankroll'],
    prompt: `Your practice bankroll is ${fmt(roll)} chips. Using the 20-buy-in guideline, what are the highest blinds you should play?`,
    options: shown.map((st) => ({ text: stakeText(st) })),
    answer: shown.indexOf(answerStake),
    fixedOrder: true,
    explanation: `20 buy-ins at ${stakeText(answerStake)} = 20 × ${fmt(buyIn(answerStake[1]))} = ${fmt(BUY_INS_NEEDED * buyIn(answerStake[1]))}, which you have. ${stakeText(next)} would need ${fmt(BUY_INS_NEEDED * buyIn(next[1]))}.`,
  }
}
