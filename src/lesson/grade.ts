import { type Card, prettyCards } from '../engine/cards'
import { showdown } from '../engine/compare'
import { evaluate, scoreHand } from '../engine/evaluator'
import type { BuildHand, Exercise, HandVsHand, MultipleChoice, PickBestHand, RangeCells } from '../content/schema'
import { RFI } from '../content/ranges/6max-100bb'
import { POSITION_NAMES, POSITIONS } from '../engine/positions'
import { ACTION_INDEX, actionInfo } from './actions'

/**
 * What a player submits: an option / seat index, a set of cards (build-the-hand), an
 * ordering of item indices (sort), or a set of hand classes (range cells).
 */
export type Answer = number | number[] | string[]

export interface Grade {
  correct: boolean
  /** The right answer in words, shown in the feedback sheet. */
  solution: string
}

export const HAND_LETTERS = ['A', 'B', 'C', 'D']
/** Button order for hand-vs-hand questions. */
export const HVH_OUTCOMES = ['A wins', 'Split pot', 'B wins'] as const

function optionText(e: MultipleChoice, i: number): string {
  const o = e.options[i]
  return o.text ?? prettyCards(o.cards ?? [])
}

/** Index into HVH_OUTCOMES. */
export function handVsHandOutcome(e: HandVsHand): number {
  const { winners } = showdown(e.board, e.hands)
  return winners.length === 2 ? 1 : winners[0] === 0 ? 0 : 2
}

export function pickBestHandWinner(e: PickBestHand): number {
  const { winners } = showdown(e.board, e.hands)
  if (winners.length !== 1) throw new Error(`pickBestHand ${e.id} has no unique winner`)
  return winners[0]
}

/** The hands from the candidates that the seat opens. */
export const rangeCellsAnswer = (e: RangeCells): string[] => e.candidates.filter((hc) => RFI[e.position].has(hc))

const sameSet = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x) => b.includes(x))

/** The correct answer for any exercise (used for grading, tests and e2e). */
export function solve(e: Exercise): Answer {
  switch (e.kind) {
    case 'multipleChoice':
      return e.answer
    case 'pickBestHand':
      return pickBestHandWinner(e)
    case 'handVsHand':
      return handVsHandOutcome(e)
    case 'buildHand':
      return evaluate([...e.hole, ...e.board]).bestFive
    case 'actionDecision':
      return ACTION_INDEX[actionInfo(e).action]
    case 'pickSeat':
      return POSITIONS.indexOf(e.answer)
    case 'sort':
      return e.items.map((_, i) => i)
    case 'rangeCells':
      return rangeCellsAnswer(e)
  }
}

/** Starting answer for an exercise: sorts start in their shuffled order, range picks start empty. */
export function initialAnswer(e: Exercise): Answer | null {
  if (e.kind === 'sort') return e.start ?? e.items.map((_, i) => i)
  if (e.kind === 'rangeCells') return []
  return null
}

function gradeBuildHand(e: BuildHand, answer: Card[]): Grade {
  const all = [...e.hole, ...e.board]
  const best = evaluate(all)
  const valid = answer.length === 5 && new Set(answer).size === 5 && answer.every((c) => all.includes(c))
  return {
    correct: valid && scoreHand(answer) === best.score,
    solution: `${best.label}: ${prettyCards(best.bestFive)}`,
  }
}

export function grade(e: Exercise, answer: Answer): Grade {
  switch (e.kind) {
    case 'multipleChoice':
      return { correct: answer === e.answer, solution: optionText(e, e.answer) }
    case 'pickBestHand': {
      const w = pickBestHandWinner(e)
      const label = evaluate([...e.hands[w], ...e.board]).label
      return { correct: answer === w, solution: `Hand ${HAND_LETTERS[w]}: ${label}` }
    }
    case 'handVsHand': {
      const o = handVsHandOutcome(e)
      return { correct: answer === o, solution: HVH_OUTCOMES[o] }
    }
    case 'buildHand':
      return gradeBuildHand(e, Array.isArray(answer) ? (answer as Card[]) : [])
    case 'actionDecision': {
      const info = actionInfo(e)
      const right = ACTION_INDEX[info.action]
      return { correct: answer === right, solution: `${info.options[right]} with ${info.hc}` }
    }
    case 'pickSeat':
      return { correct: answer === POSITIONS.indexOf(e.answer), solution: `${POSITION_NAMES[e.answer]} (${e.answer})` }
    case 'sort': {
      const order = Array.isArray(answer) ? (answer as number[]) : []
      return { correct: order.length === e.items.length && order.every((v, i) => v === i), solution: e.items.join(' → ') }
    }
    case 'rangeCells': {
      const right = rangeCellsAnswer(e)
      const picked = Array.isArray(answer) ? (answer as string[]) : []
      return { correct: sameSet(picked, right), solution: right.length ? `Opens: ${right.join(', ')}` : 'None of them' }
    }
  }
}

/** Whether the Check button should be enabled for this answer. */
export function isAnswerComplete(e: Exercise, answer: Answer | null): boolean {
  if (answer === null) return false
  if (e.kind === 'buildHand') return Array.isArray(answer) && answer.length === 5
  if (e.kind === 'sort' || e.kind === 'rangeCells') return Array.isArray(answer)
  return typeof answer === 'number'
}
