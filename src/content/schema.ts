import type { Card } from '../engine/cards'
import type { Position } from '../engine/positions'
import type { HandClass } from '../engine/ranges'

/**
 * Lesson content model.
 *
 * A lesson is a list of item *sources*: either a concrete item written by hand, or a
 * generator reference that is expanded (with a seed) into concrete exercises when the
 * lesson starts. Answers to poker questions are always computed by the engine at grading
 * time, never typed by hand.
 */

export type ConceptId = string

/** Ungraded teaching card shown inside a lesson. */
export interface TipItem {
  kind: 'tip'
  id: string
  title: string
  body: string
  cards?: Card[]
}

interface ExerciseBase {
  id: string
  /** Concepts this exercise practises (drives spaced repetition). */
  concepts: ConceptId[]
  /** Shown after answering. */
  explanation?: string
}

export interface ChoiceOption {
  text?: string
  cards?: Card[]
}

export interface MultipleChoice extends ExerciseBase {
  kind: 'multipleChoice'
  prompt: string
  /** Optional cards shown above the options (e.g. "What hand is this?"). */
  cards?: Card[]
  /** Optional board shown above the options. */
  board?: Card[]
  /** Optional face-up opponent hand (odds drills). */
  villain?: Card[]
  /** Optional 6-max table drawing shown above the options. */
  table?: { hero?: Position; highlight?: Position; active?: Position[]; bets?: Partial<Record<Position, string>>; center?: string }
  options: ChoiceOption[]
  answer: number
  /** Keep options in the written order (e.g. Fold / Call / Raise). Others are shuffled per lesson. */
  fixedOrder?: boolean
}

/** Several hands on one board: tap the winner. Authored/generated with a unique winner. */
export interface PickBestHand extends ExerciseBase {
  kind: 'pickBestHand'
  prompt: string
  board: Card[]
  hands: Card[][]
}

/** Two hands on a complete board: A wins, split, or B wins. */
export interface HandVsHand extends ExerciseBase {
  kind: 'handVsHand'
  prompt: string
  board: Card[]
  hands: [Card[], Card[]]
}

/** Tap the five cards that make the best hand out of hole cards + board. */
export interface BuildHand extends ExerciseBase {
  kind: 'buildHand'
  prompt: string
  hole: Card[]
  board: Card[]
}

/**
 * A preflop decision at the table. The right action comes from the baseline charts:
 * spot 'rfi' = folded to you (fold / limp / raise), otherwise a facing-an-open spot id
 * from content/ranges (fold / call / 3-bet).
 */
export interface ActionDecision extends ExerciseBase {
  kind: 'actionDecision'
  prompt?: string
  hero: Position
  spot: 'rfi' | string
  hand: [Card, Card]
}

/** Tap a seat on the table. `answer` is computed by the generator from the positions module. */
export interface PickSeat extends ExerciseBase {
  kind: 'pickSeat'
  prompt: string
  hero?: Position
  /** Seats still in the hand; the rest are drawn as folded. */
  active?: Position[]
  hideLabels?: boolean
  highlight?: Position
  answer: Position
}

/** Put items in order (drag, or the up/down buttons). `items` are listed in the CORRECT order. */
export interface SortItems extends ExerciseBase {
  kind: 'sort'
  prompt: string
  items: string[]
  /** Initial display order (indices into items); filled in by the lesson builder when omitted. */
  start?: number[]
  topLabel: string
  bottomLabel: string
}

/** Mark which of the candidate hands a seat opens (graded against the baseline chart). */
export interface RangeCells extends ExerciseBase {
  kind: 'rangeCells'
  prompt: string
  position: Exclude<Position, 'BB'>
  candidates: HandClass[]
}

export type Exercise = MultipleChoice | PickBestHand | HandVsHand | BuildHand | ActionDecision | PickSeat | SortItems | RangeCells
export type ExerciseKind = Exercise['kind']
export type LessonItem = TipItem | Exercise

export interface GeneratorRef {
  kind: 'gen'
  gen: string
  /** How many exercises to produce (default 1). */
  count?: number
  params?: Record<string, unknown>
}

export type ItemSource = LessonItem | GeneratorRef

export const isExercise = (item: LessonItem): item is Exercise => item.kind !== 'tip'
