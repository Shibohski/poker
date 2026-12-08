/**
 * Spaced repetition: a per-concept memory model (simplified half-life regression).
 *
 *   strength = 2^(−hoursSinceLastSeen / halfLife)
 *
 * A correct answer doubles the half-life, a wrong one halves it (floor 4h, cap 60 days).
 * Repeats within the same hour barely count (×1.1): spacing, not cramming, builds memory.
 */

export interface ConceptMemory {
  halfLifeH: number
  lastSeenAt: number
  correct: number
  wrong: number
}

export const INITIAL_HALF_LIFE_H = 12
export const MIN_HALF_LIFE_H = 4
export const MAX_HALF_LIFE_H = 24 * 60
/** Below this, a concept is "fading" and due for review. */
export const FADING = 0.5

const HOUR = 3_600_000
const clamp = (h: number) => Math.min(MAX_HALF_LIFE_H, Math.max(MIN_HALF_LIFE_H, h))

export function strength(m: ConceptMemory | undefined, now: number): number {
  if (!m) return 0
  const hours = Math.max(0, now - m.lastSeenAt) / HOUR
  return 2 ** (-hours / m.halfLifeH)
}

export function updateMemory(m: ConceptMemory | undefined, correct: boolean, now: number): ConceptMemory {
  const base = m ?? { halfLifeH: INITIAL_HALF_LIFE_H, lastSeenAt: now - HOUR, correct: 0, wrong: 0 }
  const spaced = now - base.lastSeenAt >= HOUR
  const factor = correct ? (spaced ? 2 : 1.1) : 0.5
  return {
    halfLifeH: clamp(base.halfLifeH * factor),
    lastSeenAt: now,
    correct: base.correct + (correct ? 1 : 0),
    wrong: base.wrong + (correct ? 0 : 1),
  }
}

export type MemoryMap = Record<string, ConceptMemory>

export function recordAnswers(memory: MemoryMap, concepts: readonly string[], correct: boolean, now: number): MemoryMap {
  const next = { ...memory }
  for (const c of concepts) next[c] = updateMemory(memory[c], correct, now)
  return next
}

/** Seen concepts, weakest first. */
export function weakest(memory: MemoryMap, now: number): { concept: string; strength: number }[] {
  return Object.keys(memory)
    .map((concept) => ({ concept, strength: strength(memory[concept], now) }))
    .sort((a, b) => a.strength - b.strength || a.concept.localeCompare(b.concept))
}

export const fadingConcepts = (memory: MemoryMap, now: number): string[] => weakest(memory, now).filter((x) => x.strength < FADING).map((x) => x.concept)
