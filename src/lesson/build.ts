import type { ItemSource, LessonItem } from '../content/schema'
import { GENERATORS } from '../generators'
import { mulberry32 } from '../engine/rng'

/** Expand generator references into concrete items. Same sources + seed → same lesson. */
export function buildItems(sources: readonly ItemSource[], seed: number): LessonItem[] {
  const rng = mulberry32(seed)
  let n = 0
  return sources.flatMap((source): LessonItem[] => {
    if (source.kind !== 'gen') return [source]
    const make = GENERATORS[source.gen]
    if (!make) throw new Error(`Unknown generator "${source.gen}"`)
    return Array.from({ length: source.count ?? 1 }, () => ({ ...make(rng, source.params ?? {}), id: `${source.gen}-${n++}` }))
  })
}
