import type { Card } from '../engine/cards'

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
  options: ChoiceOption[]
  answer: number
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

export type Exercise = MultipleChoice | PickBestHand | HandVsHand | BuildHand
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
