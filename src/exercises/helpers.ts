import { type Card, cardName } from '../engine/cards'
import type { Answer, Grade } from '../lesson/grade'

export type TileState = 'idle' | 'selected' | 'correct' | 'wrong' | 'disabled'

/** State of option `i` given the current answer and (optional) reveal. */
export function tileState(i: number, answer: Answer | null, reveal: Grade | null, correctIndex: number): TileState {
  if (reveal) {
    if (i === correctIndex) return 'correct'
    if (i === answer) return 'wrong'
    return 'disabled'
  }
  return i === answer ? 'selected' : 'idle'
}

export const cardsLabel = (cards: readonly Card[]) => cards.map(cardName).join(', ')
