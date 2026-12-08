import { type Card, fullDeck } from '../engine/cards'
import { describeScore, scoreHand } from '../engine/evaluator'
import { type Rng, shuffle } from '../engine/rng'

/**
 * Heads-up No-Limit Hold'em, one hand at a time (pure, no React).
 *
 * Amounts are integer chips with BB = 10, so 0.5bb steps stay exact. Seat 0 is the
 * player, seat 1 the bot. Heads-up rules: the button posts the small blind and acts
 * first preflop; the big blind acts first on every later street.
 */

export const BB = 10
export const SB = BB / 2
export const START_STACK = 100 * BB

export type Seat = 0 | 1
export type Street = 'preflop' | 'flop' | 'turn' | 'river'
export type ActionKind = 'fold' | 'check' | 'call' | 'bet' | 'raise'

/** What a player asks to do. `to` is the total bet this street for bet/raise. */
export interface Move {
  kind: ActionKind
  to?: number
}

export interface ActionLog {
  seat: Seat
  street: Street
  kind: ActionKind
  /** Chips put in by this action. */
  amount: number
  /** Total committed this street after the action. */
  to: number
  allIn: boolean
}

export interface HandResult {
  reason: 'fold' | 'showdown'
  winners: Seat[]
  /** Net chips won or lost per seat (sums to zero). */
  net: [number, number]
  /** The pot that was won. */
  pot: number
  /** Hand names at showdown. */
  hands?: [string, string]
}

export interface HandState {
  button: Seat
  deck: Card[]
  holes: [Card[], Card[]]
  board: Card[]
  startStacks: [number, number]
  stacks: [number, number]
  /** Chips put in on the current street. */
  committed: [number, number]
  /** Chips from finished streets. */
  pot: number
  street: Street
  toAct: Seat | null
  /** Size of the last bet or raise increment (a raise must be at least this much more). */
  lastRaise: number
  /** Who has acted since the last bet or raise. */
  acted: [boolean, boolean]
  actions: ActionLog[]
  result: HandResult | null
}

export const other = (s: Seat): Seat => (s === 0 ? 1 : 0)

/** Format chips as big blinds: 25 → "2.5", 1000 → "100". */
export const bb = (chips: number): string => String(Math.round(chips) / BB)

export function newHand(rng: Rng, button: Seat, stacks: [number, number] = [START_STACK, START_STACK]): HandState {
  const deck = shuffle(fullDeck(), rng)
  const bbSeat = other(button)
  const holes: [Card[], Card[]] = [
    [deck[0], deck[2]],
    [deck[1], deck[3]],
  ]
  const committed: [number, number] = [0, 0]
  committed[button] = Math.min(SB, stacks[button])
  committed[bbSeat] = Math.min(BB, stacks[bbSeat])
  const left: [number, number] = [stacks[0] - committed[0], stacks[1] - committed[1]]
  return {
    button,
    deck: deck.slice(4),
    holes,
    board: [],
    startStacks: [...stacks],
    stacks: left,
    committed,
    pot: 0,
    street: 'preflop',
    toAct: button,
    lastRaise: BB,
    acted: [false, false],
    actions: [],
    result: null,
  }
}

export const potTotal = (s: HandState): number => s.pot + s.committed[0] + s.committed[1]
export const toCall = (s: HandState, seat: Seat): number => Math.max(0, s.committed[other(seat)] - s.committed[seat])

export interface Legal {
  fold: boolean
  check: boolean
  /** Chips needed to call (0 when checking is possible). */
  call: number
  /** 'bet' when nobody has bet this street (blinds count as a bet preflop). */
  raiseKind: 'bet' | 'raise'
  /** Smallest and largest legal raise-to totals, or null when raising isn't possible. */
  minTo: number | null
  maxTo: number | null
}

export function legalActions(s: HandState): Legal {
  const seat = s.toAct
  if (seat === null) return { fold: false, check: false, call: 0, raiseKind: 'bet', minTo: null, maxTo: null }
  const owed = toCall(s, seat)
  const call = Math.min(owed, s.stacks[seat])
  const maxTo = s.committed[seat] + s.stacks[seat]
  const top = Math.max(s.committed[0], s.committed[1])
  // Raising needs chips beyond the call, and an opponent who can still put chips in.
  const canRaise = s.stacks[seat] > owed && s.stacks[other(seat)] > 0
  const minTo = Math.min(maxTo, top + s.lastRaise)
  return {
    fold: owed > 0,
    check: owed === 0,
    call,
    raiseKind: top === 0 ? 'bet' : 'raise',
    minTo: canRaise ? minTo : null,
    maxTo: canRaise ? maxTo : null,
  }
}

/** Turn any move into a legal one (clamps sizes; a check facing a bet becomes a fold). */
export function normalizeMove(s: HandState, m: Move): Move {
  const l = legalActions(s)
  switch (m.kind) {
    case 'fold':
      return l.fold ? m : { kind: 'check' }
    case 'check':
      return l.check ? m : { kind: 'fold' }
    case 'call':
      return l.check ? { kind: 'check' } : m
    default: {
      if (l.minTo === null || l.maxTo === null) return l.check ? { kind: 'check' } : { kind: 'call' }
      const to = Math.max(l.minTo, Math.min(l.maxTo, Math.round(m.to ?? l.minTo)))
      return { kind: l.raiseKind, to }
    }
  }
}

const STREETS: Street[] = ['preflop', 'flop', 'turn', 'river']

function finish(s: HandState, winners: Seat[], reason: HandResult['reason']): HandState {
  const pot = potTotal(s)
  const final: [number, number] = [s.stacks[0], s.stacks[1]]
  if (winners.length === 1) final[winners[0]] += pot
  else {
    // Split pot; an odd chip goes to the big blind (out of position).
    const half = Math.floor(pot / 2)
    final[0] += half
    final[1] += half
    final[other(s.button)] += pot - half * 2
  }
  const net: [number, number] = [final[0] - s.startStacks[0], final[1] - s.startStacks[1]]
  const result: HandResult = { reason, winners, net, pot }
  if (reason === 'showdown') {
    result.hands = [describeScore(scoreHand([...s.holes[0], ...s.board])), describeScore(scoreHand([...s.holes[1], ...s.board]))]
  }
  return { ...s, stacks: final, committed: [0, 0], pot: 0, toAct: null, result }
}

function showdown(s: HandState): HandState {
  const board = [...s.board]
  const deck = [...s.deck]
  while (board.length < 5) board.push(deck.shift()!)
  const next = { ...s, board, deck }
  const a = scoreHand([...s.holes[0], ...board])
  const b = scoreHand([...s.holes[1], ...board])
  return finish(next, a === b ? [0, 1] : a > b ? [0] : [1], 'showdown')
}

/** Close the street: return any uncalled chips, then deal on or go to showdown. */
function endStreet(s: HandState): HandState {
  const committed: [number, number] = [...s.committed]
  const stacks: [number, number] = [...s.stacks]
  const hi: Seat = committed[0] >= committed[1] ? 0 : 1
  const extra = committed[hi] - committed[other(hi)]
  if (extra > 0) {
    committed[hi] -= extra
    stacks[hi] += extra
  }
  const next: HandState = { ...s, stacks, committed: [0, 0], pot: s.pot + committed[0] + committed[1], acted: [false, false], lastRaise: BB }
  // Someone is all-in, or it was the river: deal out and show down.
  if (s.street === 'river' || stacks[0] === 0 || stacks[1] === 0) return showdown(next)
  const street = STREETS[STREETS.indexOf(s.street) + 1]
  const deal = street === 'flop' ? 3 : 1
  return {
    ...next,
    street,
    board: [...s.board, ...s.deck.slice(0, deal)],
    deck: s.deck.slice(deal),
    toAct: other(s.button),
  }
}

/** Apply a move for the seat to act. Illegal sizes are clamped (see normalizeMove). */
export function act(s: HandState, requested: Move): HandState {
  const seat = s.toAct
  if (seat === null || s.result) throw new Error('The hand is over')
  const m = normalizeMove(s, requested)
  const opp = other(seat)
  const committed: [number, number] = [...s.committed]
  const stacks: [number, number] = [...s.stacks]
  const acted: [boolean, boolean] = [...s.acted]
  let lastRaise = s.lastRaise
  let amount = 0

  if (m.kind === 'fold') {
    const log: ActionLog = { seat, street: s.street, kind: 'fold', amount: 0, to: committed[seat], allIn: false }
    return finish({ ...s, actions: [...s.actions, log] }, [opp], 'fold')
  }
  if (m.kind === 'call') amount = Math.min(toCall(s, seat), stacks[seat])
  if (m.kind === 'bet' || m.kind === 'raise') {
    const to = m.to!
    const top = Math.max(committed[0], committed[1])
    // A full raise re-opens the action; a short all-in doesn't change the minimum increment.
    if (to - top >= lastRaise) lastRaise = to - top
    amount = to - committed[seat]
    acted[opp] = false
  }
  committed[seat] += amount
  stacks[seat] -= amount
  acted[seat] = true
  const log: ActionLog = { seat, street: s.street, kind: m.kind, amount, to: committed[seat], allIn: stacks[seat] === 0 }
  const next: HandState = { ...s, committed, stacks, acted, lastRaise, actions: [...s.actions, log] }

  const matched =
    committed[0] === committed[1] || (stacks[seat] === 0 && committed[seat] <= committed[opp]) || (stacks[opp] === 0 && committed[seat] >= committed[opp])
  const done = matched && (acted[opp] || stacks[opp] === 0) && (acted[seat] || stacks[seat] === 0)
  // Nobody left who can act (the opponent is all-in): the street is over.
  if (done || stacks[opp] === 0) return endStreet(next)
  return { ...next, toAct: opp }
}
