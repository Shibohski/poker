import { type HandClass, parseRange, type Range, rangeFraction } from '../../engine/ranges'
import type { Position } from '../../engine/positions'

/**
 * Baseline preflop charts for 6-max No-Limit Hold'em cash games, 100bb deep.
 *
 * These are SIMPLIFIED teaching charts, not solver output: every hand is either always
 * in or always out (no mixed frequencies), and the small blind never limps. They follow
 * the shape of common modern charts closely enough to build good habits. Every lesson
 * answer about opening or facing a raise is computed from this file.
 */

export const CHART_NOTE = 'Simplified baseline charts for 6-max cash, 100bb. Real solver strategies mix some hands.'

/** Raise-first-in (everyone folded to you): raise these, fold the rest. */
export const RFI_TEXT: Record<Exclude<Position, 'BB'>, string> = {
  UTG: '44+, A2s+, KTs+, QTs+, JTs, T9s, 98s, AJo+, KQo',
  HJ: '33+, A2s+, K9s+, Q9s+, J9s+, T9s, 98s, 87s, 76s, ATo+, KJo+, QJo',
  CO: '22+, A2s+, K6s+, Q8s+, J8s+, T8s+, 97s+, 86s+, 75s+, 65s, 54s, A9o+, KTo+, QTo+, JTo',
  BTN: '22+, A2s+, K2s+, Q4s+, J6s+, T6s+, 96s+, 85s+, 74s+, 64s+, 53s+, 43s, A2o+, K8o+, Q9o+, J9o+, T8o+, 98o',
  SB: '22+, A2s+, K2s+, Q5s+, J7s+, T7s+, 97s+, 86s+, 75s+, 64s+, 54s, A2o+, K9o+, QTo+, JTo',
}

export type OpenPosition = keyof typeof RFI_TEXT
export const OPEN_POSITIONS = Object.keys(RFI_TEXT) as OpenPosition[]

export const RFI: Record<OpenPosition, Range> = Object.fromEntries(
  OPEN_POSITIONS.map((p) => [p, parseRange(RFI_TEXT[p])]),
) as Record<OpenPosition, Range>

/** Typical open size in big blinds (the small blind raises a bit bigger, out of position). */
export const OPEN_SIZE_BB: Record<OpenPosition, number> = { UTG: 2.5, HJ: 2.5, CO: 2.5, BTN: 2.5, SB: 3 }

/** Spots where someone has opened and it's your turn: 3-bet, call, or fold. */
export interface FacingSpot {
  id: string
  hero: Position
  opener: OpenPosition
  threeBet: Range
  call: Range
  /** One-line strategy summary, shown in explanations. */
  idea: string
}

function spot(id: string, hero: Position, opener: OpenPosition, threeBet: string, call: string, idea: string): FacingSpot {
  return { id, hero, opener, threeBet: parseRange(threeBet), call: parseRange(call), idea }
}

export const FACING_SPOTS: FacingSpot[] = [
  spot(
    'CO-vs-UTG',
    'CO',
    'UTG',
    'QQ+, AKs, AKo, A5s',
    'JJ-77, AQs-ATs, KQs, KJs, QJs, JTs, T9s, AQo',
    'UTG opens a tight range, so continue tight: 3-bet premiums, call strong suited hands and pairs, fold the rest.',
  ),
  spot(
    'BTN-vs-CO',
    'BTN',
    'CO',
    'TT+, AJs+, KQs, AQo+, A5s, A4s',
    '99-22, ATs-A6s, KJs-K9s, QJs-Q9s, JTs, J9s, T9s, 98s, 87s, 76s, 65s, AJo, KQo',
    "You'll have position for the whole hand, so you can call fairly wide and 3-bet your best hands plus a few suited-ace bluffs.",
  ),
  spot(
    'BB-vs-BTN',
    'BB',
    'BTN',
    'TT+, AJs+, KQs, AQo+, A5s, A4s, A3s',
    '99-22, ATs-A6s, A2s, KJs-K2s, QJs-Q6s, JTs-J7s, T9s-T7s, 97s+, 86s+, 75s+, 64s+, 54s, 43s, AJo-A2o, KQo-K8o, QJo-Q9o, JTo, J9o, T9o, 98o',
    "You already have 1bb in the pot and get a great price, so the big blind defends very wide against a button steal.",
  ),
]

export const facingSpot = (id: string): FacingSpot => {
  const s = FACING_SPOTS.find((x) => x.id === id)
  if (!s) throw new Error(`Unknown facing spot "${id}"`)
  return s
}

export type Action = 'fold' | 'call' | 'raise'

export function rfiAction(position: OpenPosition, hc: HandClass): Action {
  return RFI[position].has(hc) ? 'raise' : 'fold'
}

export function facingAction(s: FacingSpot, hc: HandClass): Action {
  if (s.threeBet.has(hc)) return 'raise'
  if (s.call.has(hc)) return 'call'
  return 'fold'
}

/** "15%" style share of hands a seat opens. */
export const openPercent = (p: OpenPosition): number => Math.round(rangeFraction(RFI[p]) * 100)
