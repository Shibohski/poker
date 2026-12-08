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

/** Shuffle a hand-written multiple choice so the answer isn't always in the same place. */
function withShuffledOptions(item: LessonItem, rng: Rng): LessonItem {
  if (item.kind !== 'multipleChoice' || item.fixedOrder) return item
  const order = shuffle(item.options.map((_, i) => i), rng)
  return { ...item, options: order.map((i) => item.options[i]), answer: order.indexOf(item.answer) }
}

/** Expand generator references into concrete items. Same sources + seed → same lesson. */
export function buildItems(sources: readonly ItemSource[], seed: number): LessonItem[] {
  const rng = mulberry32(seed)
  let n = 0
  return sources.flatMap((source): LessonItem[] => {
    if (source.kind !== 'gen') return [withStart(withShuffledOptions(source, rng), rng)]
    const make = GENERATORS[source.gen]
    if (!make) throw new Error(`Unknown generator "${source.gen}"`)
    return Array.from({ length: source.count ?? 1 }, () => withStart({ ...make(rng, source.params ?? {}), id: `${source.gen}-${n++}` }, rng))
  })
}
