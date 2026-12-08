/** Concepts practised by exercises. Spaced repetition tracks memory strength per concept. */
export const CONCEPTS = {
  'rankings.order': 'Hand ranking order',
  'rankings.identify': 'Naming a hand',
  'rankings.best5': 'Best five of seven',
  'rankings.kickers': 'Kickers',
  'rankings.split': 'Ties & split pots',
  'rankings.nuts': 'Finding the nuts',
  'positions.names': 'Seat names',
  'positions.order': 'Who acts when',
  'positions.value': 'Playing in position',
  'betting.vocab': 'Betting vocabulary',
  'betting.sizing': 'Bet sizes & pot math',
  'hands.notation': 'Hand notation',
  'hands.combos': 'Counting combos',
  'hands.families': 'Hand families',
  'ranges.open': 'Opening ranges',
  'ranges.facing': 'Facing an open',
  'hands.domination': 'Domination & trouble hands',
} as const satisfies Record<string, string>

export type KnownConcept = keyof typeof CONCEPTS

export const conceptLabel = (id: string): string => (CONCEPTS as Record<string, string>)[id] ?? id
