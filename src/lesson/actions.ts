import type { ActionDecision } from '../content/schema'
import { type Action, facingAction, facingSpot, OPEN_SIZE_BB, type OpenPosition, openPercent, rfiAction } from '../content/ranges/6max-100bb'
import { POSITION_NAMES, PREFLOP_ORDER, type Position } from '../engine/positions'
import { handClassOf } from '../engine/ranges'

export const ACTION_INDEX: Record<Action, number> = { fold: 0, call: 1, raise: 2 }

/** Everything needed to show and grade a preflop decision. */
export function actionInfo(e: ActionDecision) {
  const hc = handClassOf(e.hand[0], e.hand[1])
  const hero = e.hero
  if (e.spot === 'rfi') {
    const open = hero as OpenPosition
    const action = rfiAction(open, hc)
    const before = PREFLOP_ORDER.slice(0, PREFLOP_ORDER.indexOf(hero))
    const pct = openPercent(open)
    const why =
      action === 'raise'
        ? `${hc} is in the ${POSITION_NAMES[hero]}'s opening range (about ${pct}% of hands). Raise to ${OPEN_SIZE_BB[open]}bb: open-limping invites everyone in cheaply.`
        : `${hc} is too weak to open from the ${POSITION_NAMES[hero]} (it opens about ${pct}% of hands). Fold. Limping is never in the baseline plan.`
    return {
      hc,
      action,
      options: ['Fold', 'Limp', 'Raise'],
      prompt: e.prompt ?? `Folded to you in the ${POSITION_NAMES[hero]}. Your move?`,
      folded: before,
      bets: { SB: '0.5', BB: '1' } as Partial<Record<Position, string>>,
      pot: 1.5,
      why,
    }
  }
  const s = facingSpot(e.spot)
  const action = facingAction(s, hc)
  const size = OPEN_SIZE_BB[s.opener]
  const between = PREFLOP_ORDER.slice(0, PREFLOP_ORDER.indexOf(hero)).filter((p) => p !== s.opener && p !== 'SB' && p !== 'BB')
  const verdict = { raise: `${hc} is strong enough to 3-bet.`, call: `${hc} plays well as a call here.`, fold: `${hc} isn't strong enough to continue: fold.` }[action]
  const bets: Partial<Record<Position, string>> = { SB: '0.5', BB: '1', [s.opener]: String(size) }
  return {
    hc,
    action,
    options: ['Fold', 'Call', '3-bet'],
    prompt: e.prompt ?? `${POSITION_NAMES[s.opener]} raises to ${size}bb. You're in the ${POSITION_NAMES[hero]}.`,
    folded: [...between, ...(hero === 'BB' ? (['SB'] as Position[]) : [])].filter((p) => p !== hero),
    bets,
    pot: 1.5 + size,
    why: `${verdict} ${s.idea}`,
  }
}
