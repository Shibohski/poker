import type { Rng } from '../engine/rng'
import { BB, type HandState, legalActions, type Move, potTotal, toCall } from './holdem'
import { equityVsRandom, preflopStrength } from './strength'

export type BotId = 'kit' | 'pebble' | 'gulp' | 'blaze'

/**
 * A rule-based opponent. The knobs double as the classic player types:
 *   loose  – share of starting hands it plays
 *   aggression – how often it bets and raises rather than checks and calls
 *   bluff  – how often it bets with little
 *   sticky – how reluctant it is to fold once it has put chips in
 */
export interface BotStyle {
  id: BotId
  name: string
  type: string
  blurb: string
  color: string
  loose: number
  aggression: number
  bluff: number
  sticky: number
}

export const BOTS: BotStyle[] = [
  {
    id: 'kit',
    name: 'Kit the otter',
    type: 'Solid regular',
    blurb: 'Plays a fair share of hands and bets when it has something.',
    color: 'bg-sky',
    loose: 0.55,
    aggression: 0.55,
    bluff: 0.15,
    sticky: 0.35,
  },
  {
    id: 'pebble',
    name: 'Pebble the tortoise',
    type: 'Rock',
    blurb: 'Waits for big hands. When Pebble bets, believe it.',
    color: 'bg-muted',
    loose: 0.3,
    aggression: 0.35,
    bluff: 0.03,
    sticky: 0.1,
  },
  {
    id: 'gulp',
    name: 'Gulp the pelican',
    type: 'Calling station',
    blurb: 'Calls far too much and rarely bluffs. Bet your good hands.',
    color: 'bg-gold',
    loose: 0.8,
    aggression: 0.15,
    bluff: 0.03,
    sticky: 0.9,
  },
  {
    id: 'blaze',
    name: 'Blaze the fox',
    type: 'Maniac',
    blurb: 'Raises and bluffs constantly. Call down lighter, and let it bluff.',
    color: 'bg-coral',
    loose: 0.85,
    aggression: 0.9,
    bluff: 0.45,
    sticky: 0.5,
  },
]

export const botById = (id: string): BotStyle | undefined => BOTS.find((b) => b.id === id)

/** Round chips to a half big blind. */
const half = (chips: number) => Math.round(chips / (BB / 2)) * (BB / 2)

/** The bot's move for the seat to act (normally seat 1). Always legal after normalizeMove. */
export function botMove(s: HandState, style: BotStyle, rng: Rng): Move {
  const seat = s.toAct!
  const hole = s.holes[seat]
  const l = legalActions(s)
  const owed = toCall(s, seat)
  const top = Math.max(s.committed[0], s.committed[1])
  const canRaise = l.minTo !== null
  const raise = (to: number): Move => ({ kind: l.raiseKind, to: half(to) })
  const passive: Move = l.check ? { kind: 'check' } : { kind: 'call' }

  if (s.street === 'preflop') {
    const p = preflopStrength(hole)
    const opened = top > BB
    if (!opened && owed > 0) {
      // Button, first in.
      if (p >= 1 - style.loose) return canRaise ? raise(style.aggression > 0.8 ? 3 * BB : 2.5 * BB) : passive
      if (style.sticky > 0.6 && p >= 0.85 - style.loose) return passive
      return { kind: 'fold' }
    }
    if (!opened) {
      // Big blind after a limp.
      if (canRaise && p >= 1 - 0.45 * style.aggression) return raise(4 * BB)
      return { kind: 'check' }
    }
    // Facing a raise: continue less often as it gets bigger, re-raise the top.
    const size = top / BB
    const shrink = size <= 3 ? 1 : size <= 10 ? 0.55 : size <= 30 ? 0.3 : 0.18
    const continueAt = 1 - Math.min(0.95, style.loose * shrink + style.sticky * 0.1)
    const reraiseAt = 1 - (0.05 + 0.08 * style.aggression) * (size <= 10 ? 1 : 0.6)
    if (canRaise && (p >= reraiseAt || (p >= continueAt && rng() < style.bluff * 0.25))) {
      return raise(size >= 20 ? l.maxTo! : 3 * top)
    }
    if (p >= continueAt) return { kind: 'call' }
    return { kind: 'fold' }
  }

  const pot = potTotal(s)
  const eq = equityVsRandom(hole, s.board, rng, 300)
  if (owed === 0) {
    const size = pot * (style.aggression > 0.8 ? 0.85 : 0.6)
    if (canRaise && eq >= 0.72 - 0.1 * style.aggression) return raise(size)
    if (canRaise && eq < 0.4 && rng() < style.bluff) return raise(size)
    if (canRaise && eq >= 0.55 && rng() < style.aggression * 0.35) return raise(pot * 0.4)
    return { kind: 'check' }
  }
  const need = owed / (pot + owed)
  // A bettor's range beats a random hand; sticky players ignore that.
  const adjusted = eq - 0.15 * (1 - style.sticky)
  if (canRaise && eq >= 0.88 - 0.1 * style.aggression) return raise(top * 3)
  if (adjusted >= need) return { kind: 'call' }
  if (canRaise && rng() < style.bluff * 0.25) return raise(top * 3)
  return { kind: 'fold' }
}
