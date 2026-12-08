import { pick, type Rng, shuffle } from '../engine/rng'
import type { MultipleChoice } from '../content/schema'

/**
 * Unit 7: player types from two common stats.
 *   VPIP – % of hands where a player voluntarily puts chips in preflop
 *   PFR  – % of hands they raise preflop
 * Stats are drawn from clean bands so each describes exactly one type.
 */

export type PlayerType = 'rock' | 'tag' | 'station' | 'maniac'

export const TYPE_TEXT: Record<PlayerType, string> = {
  rock: 'Rock (like Pebble)',
  tag: 'Solid regular (like Kit)',
  station: 'Calling station (like Gulp)',
  maniac: 'Maniac (like Blaze)',
}

const TYPE_WHY: Record<PlayerType, string> = {
  rock: 'Very few hands played: a rock waits for strong cards.',
  tag: 'A moderate share of hands, and they raise most of them: tight and aggressive.',
  station: 'Plays lots of hands but rarely raises: loose and passive, calls far too much.',
  maniac: 'Plays lots of hands and raises many of them: loose and very aggressive.',
}

const between = (rng: Rng, lo: number, hi: number) => lo + Math.floor(rng() * (hi - lo + 1))

export function statsFor(type: PlayerType, rng: Rng): { vpip: number; pfr: number } {
  switch (type) {
    case 'rock': {
      const vpip = between(rng, 8, 14)
      return { vpip, pfr: between(rng, 4, vpip - 2) }
    }
    case 'tag': {
      const vpip = between(rng, 18, 26)
      return { vpip, pfr: between(rng, vpip - 6, vpip - 2) }
    }
    case 'station':
      return { vpip: between(rng, 38, 60), pfr: between(rng, 3, 9) }
    default:
      return { vpip: between(rng, 45, 70), pfr: between(rng, 30, 42) }
  }
}

/** The type a pair of stats belongs to (null outside the bands used here). */
export function typeFromStats(vpip: number, pfr: number): PlayerType | null {
  if (vpip <= 14 && pfr < vpip) return 'rock'
  if (vpip >= 18 && vpip <= 26 && pfr >= vpip - 6 && pfr < vpip) return 'tag'
  if (vpip >= 38 && pfr <= 9) return 'station'
  if (vpip >= 45 && pfr >= 30) return 'maniac'
  return null
}

const TYPES: PlayerType[] = ['rock', 'tag', 'station', 'maniac']

export function playerTypeQuiz(rng: Rng): MultipleChoice {
  const type = pick(TYPES, rng)
  const { vpip, pfr } = statsFor(type, rng)
  const order = shuffle(TYPES, rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['reads.types'],
    prompt: `An opponent's stats over 300 hands: VPIP ${vpip}%, PFR ${pfr}%. What type of player is this?`,
    options: order.map((t) => ({ text: TYPE_TEXT[t] })),
    answer: order.indexOf(type),
    explanation: `VPIP ${vpip}% / PFR ${pfr}%. ${TYPE_WHY[type]}`,
  }
}

const ADJUST: Record<PlayerType, string> = {
  rock: 'Steal their blinds often, but fold to their big bets',
  tag: 'Play solid poker and avoid fancy bluffs',
  station: 'Value bet thinner and bluff much less',
  maniac: 'Call down lighter and let them bluff',
}

const DESCRIBE: Record<PlayerType, string> = {
  rock: 'folds almost every hand and only bets with strong cards',
  tag: 'plays a fair range and bets and raises with purpose',
  station: 'calls nearly every bet but rarely raises',
  maniac: 'raises and bluffs constantly',
}

export function adjustmentQuiz(rng: Rng): MultipleChoice {
  const type = pick(TYPES, rng)
  const order = shuffle(TYPES, rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['reads.adjust'],
    prompt: `Your opponent ${DESCRIBE[type]}. What is your best adjustment?`,
    options: order.map((t) => ({ text: ADJUST[t] })),
    answer: order.indexOf(type),
    explanation: {
      rock: "A rock gives up blinds too easily but has it when they fight back. Take the small pots, give them the big ones.",
      tag: 'Against a strong regular there is little to exploit. Stay solid and look for small edges.',
      station: "A station won't fold, so bluffs fail. But they pay off value bets with worse hands, even thin ones.",
      maniac: 'A maniac bets weak hands often. Let them bluff into you and call down with decent hands.',
    }[type],
  }
}
