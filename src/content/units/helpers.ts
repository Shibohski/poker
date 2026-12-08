import type { MultipleChoice, SortItems, TipItem } from '../schema'

/** A hand-written multiple choice. List the right answer first: options are shuffled per lesson. */
export const mc = (id: string, concepts: string[], prompt: string, options: string[], explanation: string): MultipleChoice => ({
  kind: 'multipleChoice',
  id,
  concepts,
  prompt,
  options: options.map((text) => ({ text })),
  answer: 0,
  explanation,
})

export const tip = (id: string, title: string, body: string): TipItem => ({ kind: 'tip', id, title, body })

/** A sort exercise; `items` are written in the correct order. */
export const sortOf = (id: string, concepts: string[], prompt: string, items: string[], top: string, bottom: string, explanation: string): SortItems => ({
  kind: 'sort',
  id,
  concepts,
  prompt,
  items,
  topLabel: top,
  bottomLabel: bottom,
  explanation,
})

/** The same exercise under a new id (for checkpoints that revisit earlier questions). */
export const again = <T extends { id: string }>(item: T, prefix: string): T => ({ ...item, id: `${prefix}-${item.id}` })
