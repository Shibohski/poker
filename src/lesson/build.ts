import type { ItemSource, LessonItem } from '../content/schema'
import { GENERATORS } from '../generators'
import { mulberry32, type Rng, shuffle } from '../engine/rng'

/** Give sort exercises a shuffled starting order that is never already correct. */
function withStart(item: LessonItem, rng: Rng): LessonItem {
  if (item.kind !== 'sort' || item.start) return item
  const ids = item.items.map((_, i) => i)
  let start = shuffle(ids, rng)
  if (start.every((v, i) => v === i)) start = [...ids.slice(1), ids[0]]
  return { ...item, start }
}

/** Expand generator references into concrete items. Same sources + seed → same lesson. */
export function buildItems(sources: readonly ItemSource[], seed: number): LessonItem[] {
  const rng = mulberry32(seed)
  let n = 0
  return sources.flatMap((source): LessonItem[] => {
    if (source.kind !== 'gen') return [withStart(source, rng)]
    const make = GENERATORS[source.gen]
    if (!make) throw new Error(`Unknown generator "${source.gen}"`)
    return Array.from({ length: source.count ?? 1 }, () => withStart({ ...make(rng, source.params ?? {}), id: `${source.gen}-${n++}` }, rng))
  })
}
