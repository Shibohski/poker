import { isExercise, type LessonItem } from '../content/schema'
import type { Grade } from './grade'

/**
 * Lesson session state machine (pure, no React).
 *
 *   answering --submit--> feedback --advance--> answering (next item) … --> done
 *
 * A wrong answer sends the item to the back of the queue, so every exercise must be
 * answered correctly once before the lesson ends (Duolingo-style).
 */

export interface AttemptLog {
  itemId: string
  concepts: string[]
  correct: boolean
}

/** What a finished lesson or practice session reports. */
export interface LessonSummary {
  accuracy: number
  mistakes: number
  exercises: number
  durationMs: number
  log: AttemptLog[]
}

export interface SessionState {
  items: LessonItem[]
  /** Indices into `items`; queue[0] is the current item. */
  queue: number[]
  status: 'answering' | 'feedback' | 'done'
  lastGrade: Grade | null
  /** Items cleared so far (drives the progress bar). */
  cleared: number
  mistakes: number
  /** Exercises answered correctly on the first try. */
  firstTryCorrect: number
  attempts: Record<number, number>
  log: AttemptLog[]
  /** Increments every time a new item is shown, so views can reset their local state. */
  turn: number
}

export function startSession(items: LessonItem[]): SessionState {
  if (items.length === 0) throw new Error('A lesson needs at least one item')
  return {
    items,
    queue: items.map((_, i) => i),
    status: 'answering',
    lastGrade: null,
    cleared: 0,
    mistakes: 0,
    firstTryCorrect: 0,
    attempts: {},
    log: [],
    turn: 0,
  }
}

export const currentItem = (s: SessionState): LessonItem | undefined => s.items[s.queue[0]]

export const exerciseCount = (s: SessionState): number => s.items.filter(isExercise).length

export const progress = (s: SessionState): number => s.cleared / s.items.length

/** Share of exercises answered right the first time (1 for a lesson of tips only). */
export function accuracy(s: SessionState): number {
  const n = exerciseCount(s)
  return n === 0 ? 1 : s.firstTryCorrect / n
}

export function submit(s: SessionState, grade: Grade): SessionState {
  const index = s.queue[0]
  const item = s.items[index]
  if (s.status !== 'answering' || !item || !isExercise(item)) throw new Error('Nothing to submit')
  const tries = s.attempts[index] ?? 0
  return {
    ...s,
    status: 'feedback',
    lastGrade: grade,
    mistakes: s.mistakes + (grade.correct ? 0 : 1),
    firstTryCorrect: s.firstTryCorrect + (grade.correct && tries === 0 ? 1 : 0),
    attempts: { ...s.attempts, [index]: tries + 1 },
    log: [...s.log, { itemId: item.id, concepts: item.concepts, correct: grade.correct }],
  }
}

/** Move on: after feedback, or past a tip card. */
export function advance(s: SessionState): SessionState {
  const [index, ...rest] = s.queue
  const item = s.items[index]
  if (!item || s.status === 'done') return s
  if (isExercise(item) && s.status !== 'feedback') throw new Error('Answer before advancing')
  const retry = isExercise(item) && s.lastGrade && !s.lastGrade.correct
  const queue = retry ? [...rest, index] : rest
  return {
    ...s,
    queue,
    cleared: s.cleared + (retry ? 0 : 1),
    status: queue.length === 0 ? 'done' : 'answering',
    lastGrade: null,
    turn: s.turn + 1,
  }
}
