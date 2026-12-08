import { allLessons, LESSON_CONTENT } from '../content/lessons'
import { type Exercise, isExercise } from '../content/schema'
import { mulberry32, shuffle } from '../engine/rng'
import { FADING, type MemoryMap, strength } from '../game/srs'
import type { LessonRecord } from '../game/progress'
import { buildItems } from './build'

/** Concepts a lesson practises (from its items, built once with a fixed seed). */
const conceptCache = new Map<string, string[]>()
export function lessonConcepts(lessonId: string): string[] {
  let out = conceptCache.get(lessonId)
  if (!out) {
    const sources = LESSON_CONTENT[lessonId] ?? []
    out = [...new Set(buildItems(sources, 1).filter(isExercise).flatMap((e) => e.concepts))]
    conceptCache.set(lessonId, out)
  }
  return out
}

/** A completed lesson whose concepts have faded is "cracked" on the path and due for review. */
export function lessonNeedsReview(lessonId: string, memory: MemoryMap, now: number): boolean {
  return lessonConcepts(lessonId).some((c) => memory[c] && strength(memory[c], now) < FADING)
}

export const PRACTICE_SIZE = 10

/**
 * A review session from the player's weakest concepts, drawn from lessons they have
 * completed. Generators make fresh hands every time, so practice never repeats exactly.
 */
export function buildPractice(lessons: Record<string, LessonRecord>, memory: MemoryMap, now: number, seed: number): { items: Exercise[]; focus: string[] } {
  const done = allLessons().filter((l) => lessons[l.id]?.completions)
  if (!done.length) return { items: [], focus: [] }
  const rng = mulberry32(seed)
  const pool = shuffle(
    done.flatMap((l, i) =>
      buildItems(LESSON_CONTENT[l.id] ?? [], seed + i)
        .filter(isExercise)
        .map((e) => ({ ...e, id: `${l.id}:${e.id}` })),
    ),
    rng,
  )
  const concepts = [...new Set(pool.flatMap((e) => e.concepts))]
  // Weakest first; never-seen concepts count as strength 0.
  const ranked = concepts.map((c) => ({ c, s: strength(memory[c], now) })).sort((a, b) => a.s - b.s || a.c.localeCompare(b.c))
  const focus = ranked.slice(0, 4).map((x) => x.c)

  const picked: Exercise[] = []
  const used = new Set<string>()
  // Round-robin across the focus concepts, then fill with anything else.
  for (let round = 0; picked.length < PRACTICE_SIZE && round < PRACTICE_SIZE; round++) {
    for (const c of focus) {
      const e = pool.find((x) => !used.has(x.id) && x.concepts.includes(c))
      if (e && picked.length < PRACTICE_SIZE) {
        picked.push(e)
        used.add(e.id)
      }
    }
  }
  for (const e of pool) {
    if (picked.length >= PRACTICE_SIZE) break
    if (!used.has(e.id)) {
      picked.push(e)
      used.add(e.id)
    }
  }
  return { items: picked, focus }
}
