/**
 * 6-max table positions.
 *
 * Preflop, the blinds are posted and action starts left of the big blind (UTG) and ends
 * with the big blind. Postflop, action starts with the first active seat left of the
 * button (SB) and the button acts last: that is why the button is the best seat.
 */

export const POSITIONS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'] as const
export type Position = (typeof POSITIONS)[number]

export const POSITION_NAMES: Record<Position, string> = {
  UTG: 'Under the Gun',
  HJ: 'Hijack',
  CO: 'Cutoff',
  BTN: 'Button',
  SB: 'Small Blind',
  BB: 'Big Blind',
}

export type Street = 'preflop' | 'flop' | 'turn' | 'river'

/** Preflop acting order. */
export const PREFLOP_ORDER: readonly Position[] = POSITIONS

/** Postflop acting order (flop, turn, river). */
export const POSTFLOP_ORDER: readonly Position[] = ['SB', 'BB', 'UTG', 'HJ', 'CO', 'BTN']

export function actingOrder(street: Street): readonly Position[] {
  return street === 'preflop' ? PREFLOP_ORDER : POSTFLOP_ORDER
}

/** Order in which the given (still active) seats act on a street. */
export function orderAmong(seats: readonly Position[], street: Street): Position[] {
  return actingOrder(street).filter((p) => seats.includes(p))
}

export function actsBefore(a: Position, b: Position, street: Street): boolean {
  const order = actingOrder(street)
  return order.indexOf(a) < order.indexOf(b)
}

/** Postflop, a player is "in position" on an opponent if they act after them. */
export const isInPosition = (player: Position, opponent: Position): boolean => actsBefore(opponent, player, 'flop')

/**
 * Seat index going clockwise from the button (BTN = 0, SB = 1, BB = 2, UTG = 3, HJ = 4, CO = 5).
 * Used to place seats around a table drawing.
 */
export function seatFromButton(p: Position): number {
  return (['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO'] as const).indexOf(p)
}

export const isBlind = (p: Position): boolean => p === 'SB' || p === 'BB'
