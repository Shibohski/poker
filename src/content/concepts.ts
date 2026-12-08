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
  'odds.outs': 'Counting outs',
  'odds.rule24': 'Rule of 2 and 4',
  'odds.potOdds': 'Pot odds',
  'odds.callFold': 'Call or fold on a draw',
  'postflop.texture': 'Board texture',
  'postflop.madeHand': 'Naming your hand',
  'postflop.cbet': 'Continuation bets',
  'postflop.value': 'Value & protection',
  'bluff.breakeven': 'Bluff break-even',
  'bluff.selection': 'Choosing bluffs',
  'bluff.semi': 'Semi-bluffs',
  'bluff.blockers': 'Blockers',
} as const satisfies Record<string, string>

export type KnownConcept = keyof typeof CONCEPTS

export const conceptLabel = (id: string): string => (CONCEPTS as Record<string, string>)[id] ?? id
