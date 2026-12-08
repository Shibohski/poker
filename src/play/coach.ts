import { describeScore, scoreHand } from '../engine/evaluator'
import type { Rng } from '../engine/rng'
import { BB, bb, type HandState, type Move, normalizeMove, potTotal, toCall } from './holdem'
import { equityVsRandom, handLabel, isSpeculative, topShare } from './strength'

export type Verdict = 'good' | 'ok' | 'mistake'

export interface CoachNote {
  verdict: Verdict
  title: string
  detail: string
}

const pct = (x: number) => `${Math.round(x * 100)}%`
const note = (verdict: Verdict, title: string, detail: string): CoachNote => ({ verdict, title, detail })

/**
 * Feedback on the player's move (seat 0) *before* it is applied. These are simplified
 * heads-up guidelines, not solver output: preflop uses how strong the hand is among
 * all starting hands; postflop uses equity against a random hand, discounted when facing
 * a bet because betting ranges are stronger than random.
 */
export function coachMove(s: HandState, requested: Move, rng: Rng): CoachNote {
  const m = normalizeMove(s, requested)
  const hole = s.holes[0]
  const owed = toCall(s, 0)
  const pot = potTotal(s)
  const top = Math.max(s.committed[0], s.committed[1])
  const aggressive = m.kind === 'bet' || m.kind === 'raise'

  if (s.street === 'preflop') {
    const t = topShare(hole)
    const hand = `${handLabel(hole)} is in the ${t <= 0.5 ? `top ${pct(t)}` : `bottom ${pct(1 - t)}`} of starting hands`
    if (top <= BB && owed > 0) {
      // Button, first in: heads-up the button opens around 80% of hands.
      if (aggressive)
        return t <= 0.8
          ? note('good', 'Good open', `${hand}. Heads-up, the button raises most hands: you act last on every street.`)
          : note('ok', 'Loose open', `${hand}. Fine now and then, but the very weakest hands lose money even on the button.`)
      if (m.kind === 'call')
        return note('ok', 'A limp', `${hand}. Limping lets the big blind see a cheap flop. Raising (or folding the worst hands) wins the blinds more often.`)
      return t <= 0.65
        ? note('mistake', 'Too tight', `${hand}. Heads-up, the button should play about 80% of hands. Folding gives up the blinds without a fight.`)
        : t <= 0.8
          ? note('ok', 'Borderline fold', `${hand}. Raising is standard heads-up, but this is near the bottom of the range.`)
          : note('good', 'Fine fold', `${hand}. Near the bottom of the deck, so a fold is fine.`)
    }
    if (top <= BB) {
      // Big blind after a limp.
      if (aggressive)
        return t <= 0.5
          ? note('good', 'Punish the limp', `${hand}. Raising a good hand builds a pot while you're ahead.`)
          : note('ok', 'Loose raise', `${hand}. Raising a weak hand out of position builds a pot you'd rather keep small.`)
      return t <= 0.2
        ? note('ok', 'Raise it up', `${hand}. Strong enough to raise and punish the limp.`)
        : note('good', 'Free flop', `${hand}. Checking sees a free flop.`)
    }
    // Facing a raise: defend wide against small raises, tight against big ones.
    const size = top / BB
    const defend = size <= 3 ? 0.65 : size <= 5 ? 0.45 : size <= 12 ? 0.25 : 0.1
    const value = size <= 3 ? 0.12 : size <= 12 ? 0.06 : 0.03
    const price = `You pay ${bb(owed)}bb to win ${bb(pot + owed)}bb`
    if (m.kind === 'fold') {
      if (t <= defend * 0.7) return note('mistake', 'Folded too much', `${hand}. ${price}, so against a ${bb(top)}bb raise this should continue.`)
      if (t <= defend) return note('ok', 'Close fold', `${hand}. Against a ${bb(top)}bb raise, a call is fine too.`)
      return note('good', 'Good fold', `${hand}. Too weak to continue against a ${bb(top)}bb raise.`)
    }
    if (m.kind === 'call') {
      if (t <= value) return note('ok', 'Strong enough to re-raise', `${hand}. Calling works, but re-raising wins more with a hand this good.`)
      if (t <= defend) return note('good', 'Good call', `${hand}. ${price}: a good price for this hand.`)
      if (t <= defend * 1.4) return note('ok', 'Loose call', `${hand}. A little loose against a ${bb(top)}bb raise.`)
      return note('mistake', 'Too loose', `${hand}. Against a ${bb(top)}bb raise this hand is often dominated. Fold it.`)
    }
    if (t <= value) return note('good', 'Value re-raise', `${hand}. Re-raise and get chips in while you're ahead.`)
    if (t <= defend && isSpeculative(hole)) return note('ok', 'Bluff re-raise', `${hand}. A playable bluff, since it can still hit the flop. Use sparingly.`)
    return note('mistake', 'Risky re-raise', `${hand}. Re-raising a hand this weak against a ${bb(top)}bb raise burns chips when called.`)
  }

  const eq = equityVsRandom(hole, s.board, rng, 600)
  const made = describeScore(scoreHand([...hole, ...s.board]))
  const vs = `${made}: about ${pct(eq)} against a random hand`
  const river = s.street === 'river'

  if (owed > 0) {
    const need = owed / (pot + owed)
    const realistic = eq - 0.12
    const price = `Calling needs ${pct(need)} (${bb(owed)} to win ${bb(pot + owed)})`
    if (m.kind === 'fold') {
      if (realistic >= need + 0.1) return note('mistake', 'Folded a good price', `${vs}. ${price}, and even against a betting range you have more.`)
      if (realistic >= need) return note('ok', 'Close fold', `${vs}. ${price}. A call was fine too.`)
      return note('good', 'Good fold', `${vs}. ${price}. Against a betting range you're short.`)
    }
    if (m.kind === 'call') {
      if (realistic >= need - 0.03) return note('good', 'Good call', `${vs}. ${price}, so the price is right.`)
      if (realistic >= need - 0.12) return note('ok', 'Thin call', `${vs}. ${price}. Bettors usually have better than random, so this is loose.`)
      return note('mistake', 'Expensive call', `${vs}. ${price}. Against a betting range you're well short.`)
    }
    if (eq >= 0.75) return note('good', 'Raise for value', `${vs}. Raise to get more chips in while you're ahead.`)
    if (!river && eq >= 0.3) return note('ok', 'Semi-bluff raise', `${vs}. It can win now or improve later. Fine in small doses.`)
    if (river && eq < 0.75 && eq >= 0.4) return note('mistake', 'Raise with a medium hand', `${vs}. On the river a raise only gets called by better hands.`)
    return note('ok', 'Bluff raise', `${vs}. A pure bluff: it needs a player who folds a lot.`)
  }

  if (aggressive) {
    const sizing = m.to! > pot * 1.5 ? ' That size is a big overbet. Most bets are a third to a full pot.' : ''
    if (eq >= 0.62) return note('good', 'Value bet', `${vs}. Bet so worse hands pay you.${sizing}`)
    if (eq < 0.4) return note('ok', river ? 'Bluff' : 'Semi-bluff', `${vs}. ${river ? 'A bluff works only if they fold often.' : 'Betting can win the pot now, and you can still improve.'}${sizing}`)
    return note('ok', 'Thin bet', `${vs}. Medium hands often prefer to check: a bet folds out worse and gets called by better.${sizing}`)
  }
  if (eq >= 0.75) return note('ok', 'Missed value', `${vs}. A strong hand: betting builds the pot.`)
  return note('good', 'Good check', `${vs}. Checking keeps the pot small.`)
}
