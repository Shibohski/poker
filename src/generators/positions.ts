import type { MultipleChoice, PickSeat, SortItems } from '../content/schema'
import { isInPosition, orderAmong, POSITION_NAMES, POSITIONS, type Position, POSTFLOP_ORDER, PREFLOP_ORDER } from '../engine/positions'
import { pick, type Rng, sample, shuffle } from '../engine/rng'

const seatLabel = (p: Position) => `${POSITION_NAMES[p]} (${p})`

const SEAT_HINTS: Record<Position, string> = {
  UTG: 'Under the Gun sits just left of the big blind and acts first preflop.',
  HJ: 'The Hijack sits two seats right of the button.',
  CO: 'The Cutoff sits just right of the button.',
  BTN: 'The Button holds the dealer chip and acts last after the flop.',
  SB: 'The Small Blind sits just left of the button and posts half a big blind.',
  BB: 'The Big Blind posts one big blind and acts last preflop.',
}

/** "Tap the Cutoff." */
export function nameSeat(rng: Rng): PickSeat {
  const answer = pick(POSITIONS, rng)
  return {
    kind: 'pickSeat',
    id: '',
    concepts: ['positions.names'],
    prompt: `Tap the ${POSITION_NAMES[answer]}`,
    answer,
    hideLabels: true,
    explanation: SEAT_HINTS[answer],
  }
}

/** "What's the highlighted seat called?" */
export function seatName(rng: Rng): MultipleChoice {
  const answer = pick(POSITIONS, rng)
  const options = shuffle([answer, ...sample(POSITIONS.filter((p) => p !== answer), 3, rng)], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['positions.names'],
    prompt: 'What is the highlighted seat called?',
    table: { highlight: answer },
    options: options.map((p) => ({ text: seatLabel(p) })),
    answer: options.indexOf(answer),
    explanation: SEAT_HINTS[answer],
  }
}

/** First or last to act, preflop (everyone dealt in) or postflop (a few players left). */
export function whoActs(rng: Rng, params: { street?: 'preflop' | 'postflop' } = {}): PickSeat {
  const street = params.street ?? (rng() < 0.35 ? 'preflop' : 'postflop')
  const first = rng() < 0.5
  if (street === 'preflop') {
    const answer = first ? PREFLOP_ORDER[0] : PREFLOP_ORDER[5]
    return {
      kind: 'pickSeat',
      id: '',
      concepts: ['positions.order'],
      prompt: `Preflop, who acts ${first ? 'first' : 'last'}?`,
      answer,
      explanation: first
        ? 'Preflop, action starts left of the big blind: Under the Gun.'
        : 'Preflop, the big blind acts last: the blinds were forced in, so they get the final say.',
    }
  }
  const active = sample(POSITIONS, 2 + Math.floor(rng() * 3), rng)
  const order = orderAmong(active, 'flop')
  const answer = first ? order[0] : order[order.length - 1]
  return {
    kind: 'pickSeat',
    id: '',
    concepts: ['positions.order'],
    prompt: `${order.length} players see the flop. Who acts ${first ? 'first' : 'last'}?`,
    active,
    answer,
    explanation: `After the flop, action starts left of the button and the button acts last. Order here: ${order.join(' → ')}.`,
  }
}

/** Put seats into acting order. */
export function actingOrder(rng: Rng, params: { street?: 'preflop' | 'postflop' } = {}): SortItems {
  const street = params.street ?? (rng() < 0.5 ? 'preflop' : 'postflop')
  const seats = sample(POSITIONS, 4, rng)
  const order = (street === 'preflop' ? PREFLOP_ORDER : POSTFLOP_ORDER).filter((p) => seats.includes(p))
  return {
    kind: 'sort',
    id: '',
    concepts: ['positions.order'],
    prompt: street === 'preflop' ? 'Put these seats in preflop acting order' : 'Put these seats in acting order after the flop',
    items: order.map(seatLabel),
    topLabel: 'Acts first',
    bottomLabel: 'Acts last',
    explanation:
      street === 'preflop'
        ? 'Preflop: UTG → HJ → CO → BTN → SB → BB.'
        : 'Flop, turn and river: SB → BB → UTG → HJ → CO → BTN. The button is always last.',
  }
}

/** Heads-up after the flop: which seat has position? */
export function whoHasPosition(rng: Rng): PickSeat {
  const [hero, villain] = sample(POSITIONS, 2, rng)
  const answer = isInPosition(hero, villain) ? hero : villain
  return {
    kind: 'pickSeat',
    id: '',
    concepts: ['positions.value'],
    prompt: `You're in the ${POSITION_NAMES[hero]} against the ${POSITION_NAMES[villain]}. Who has position after the flop?`,
    hero,
    active: [hero, villain],
    answer,
    explanation: `The ${POSITION_NAMES[answer]} acts last on every postflop street, seeing the other player's action before deciding.`,
  }
}

/** Pot arithmetic for an open and a call. */
export function potSize(rng: Rng): MultipleChoice {
  const opener = pick(['UTG', 'HJ', 'CO', 'BTN'] as Position[], rng)
  const callers = PREFLOP_ORDER.slice(PREFLOP_ORDER.indexOf(opener) + 1)
  const caller = pick(callers, rng)
  const size = pick([2, 2.5, 3], rng)
  // Blinds not involved in the hand stay in the pot as dead money.
  const dead = (caller === 'SB' ? 0 : 0.5) + (caller === 'BB' ? 0 : 1)
  const pot = size * 2 + dead
  const wrong = [size * 2, size * 2 + 1.5 + (caller === 'SB' ? 0.5 : caller === 'BB' ? 1 : 0), pot + 1, pot - 0.5, size + 1.5].filter((x, i, a) => x !== pot && x > 0 && a.indexOf(x) === i)
  const options = shuffle([pot, ...sample(wrong, 3, rng)], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['betting.sizing'],
    prompt: `Blinds are 0.5bb / 1bb. The ${POSITION_NAMES[opener]} raises to ${size}bb, the ${POSITION_NAMES[caller]} calls, everyone else folds. How big is the pot?`,
    table: { active: [opener, caller], bets: { [opener]: String(size), [caller]: String(size), ...(caller !== 'SB' && { SB: '0.5' }), ...(caller !== 'BB' && { BB: '1' }) } },
    options: options.map((x) => ({ text: `${x}bb` })),
    answer: options.indexOf(pot),
    explanation: `${size} + ${size} from the two players${dead ? `, plus ${dead}bb of blinds left behind by folders` : ''} = ${pot}bb.`,
  }
}
