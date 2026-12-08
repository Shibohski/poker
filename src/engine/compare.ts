import { assertNoDuplicates, type Card } from './cards'
import { evaluate, type HandResult, scoreHand } from './evaluator'

export interface ShowdownResult {
  results: HandResult[]
  /** Indices of the winning hands; more than one = split pot. */
  winners: number[]
}

/** Evaluate every player's hole cards on a complete (or partial, ≥3 card) board. */
export function showdown(board: readonly Card[], holes: readonly (readonly Card[])[]): ShowdownResult {
  assertNoDuplicates([...board, ...holes.flat()])
  const results = holes.map((h) => evaluate([...h, ...board]))
  const best = Math.max(...results.map((r) => r.score))
  const winners = results.flatMap((r, i) => (r.score === best ? [i] : []))
  return { results, winners }
}

/** 1 if a beats b, -1 if b beats a, 0 if they split. Both arrays are complete hands (5–7 cards). */
export function compareHands(a: readonly Card[], b: readonly Card[]): 1 | 0 | -1 {
  const d = scoreHand(a) - scoreHand(b)
  return d > 0 ? 1 : d < 0 ? -1 : 0
}
