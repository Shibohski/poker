import { BB, bb, type HandState, legalActions, type Move, potTotal } from './holdem'

export interface ActionOption {
  id: string
  label: string
  move: Move
}

const half = (chips: number) => Math.round(chips / (BB / 2)) * (BB / 2)

/** The buttons offered to the player (seat 0): fold, check/call, and a few sizes. */
export function playerOptions(s: HandState): ActionOption[] {
  if (s.toAct !== 0 || s.result) return []
  const l = legalActions(s)
  const out: ActionOption[] = []
  if (l.fold) out.push({ id: 'fold', label: 'Fold', move: { kind: 'fold' } })
  out.push(l.check ? { id: 'passive', label: 'Check', move: { kind: 'check' } } : { id: 'passive', label: `Call ${bb(l.call)}`, move: { kind: 'call' } })
  if (l.minTo === null || l.maxTo === null) return out

  const top = Math.max(s.committed[0], s.committed[1])
  const pot = potTotal(s)
  let targets: number[]
  let names: string[]
  if (s.street === 'preflop' && top <= BB) {
    targets = s.button === 0 ? [2.5 * BB, 3 * BB] : [4 * BB]
    names = targets.map(() => '')
  } else if (top === 0) {
    targets = [pot / 3, (pot * 2) / 3, pot]
    names = ['⅓ pot', '⅔ pot', 'Pot']
  } else {
    targets = [top * 3]
    names = ['3×']
  }
  const seen = new Set<number>()
  targets.forEach((t, i) => {
    const to = Math.max(l.minTo!, Math.min(l.maxTo!, half(t)))
    if (to >= l.maxTo! || seen.has(to)) return
    seen.add(to)
    const verb = l.raiseKind === 'bet' ? `Bet ${bb(to)}` : `Raise to ${bb(to)}`
    out.push({ id: `size-${i}`, label: names[i] ? `${verb} (${names[i]})` : verb, move: { kind: l.raiseKind, to } })
  })
  out.push({ id: 'allin', label: `All-in ${bb(l.maxTo)}`, move: { kind: l.raiseKind, to: l.maxTo } })
  return out
}

/** "Raises to 7.5", "Checks", … for the action bubble. */
export function describeAction(a: { kind: string; to: number; amount: number; allIn: boolean }): string {
  if (a.allIn && a.kind !== 'fold') return `All-in ${bb(a.to)}`
  switch (a.kind) {
    case 'fold':
      return 'Folds'
    case 'check':
      return 'Checks'
    case 'call':
      return `Calls ${bb(a.amount)}`
    case 'bet':
      return `Bets ${bb(a.to)}`
    default:
      return `Raises to ${bb(a.to)}`
  }
}
