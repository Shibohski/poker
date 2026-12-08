/** Concepts practised by exercises. Spaced repetition tracks memory strength per concept. */
export const CONCEPTS = {
  'rankings.order': 'Hand ranking order',
  'rankings.identify': 'Naming a hand',
  'rankings.best5': 'Best five of seven',
  'rankings.kickers': 'Kickers',
  'rankings.split': 'Ties & split pots',
  'rankings.nuts': 'Finding the nuts',
} as const satisfies Record<string, string>

export type KnownConcept = keyof typeof CONCEPTS

export const conceptLabel = (id: string): string => (CONCEPTS as Record<string, string>)[id] ?? id
