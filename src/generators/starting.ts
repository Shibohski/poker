import type { ActionDecision, MultipleChoice, RangeCells, SortItems } from '../content/schema'
import { facingAction, FACING_SPOTS, OPEN_POSITIONS, type OpenPosition, openPercent, RFI } from '../content/ranges/6max-100bb'
import type { Card } from '../engine/cards'
import { calculateEquity } from '../engine/equity'
import { POSITION_NAMES } from '../engine/positions'
import { ALL_HAND_CLASSES, combosOf, comboCount, type HandClass, handClassInfo, parseRange } from '../engine/ranges'
import { mulberry32, pick, type Rng, sample, shuffle } from '../engine/rng'
import { rankChar } from '../engine/cards'

const comboOf = (hc: HandClass, rng: Rng): [Card, Card] => pick(combosOf(hc), rng)

/** Two cards → their 169-notation class. */
export function handNotation(rng: Rng): MultipleChoice {
  const hc = pick(ALL_HAND_CLASSES, rng)
  const hand = comboOf(hc, rng)
  const { high, low, pair, suited } = handClassInfo(hc)
  const hi = rankChar(high)
  const lo = rankChar(low)
  const candidates = pair
    ? [hc, `${hi}${hi}s`, `${hi}${hi}o`, `${hi}${rankChar(Math.max(2, low - 1))}o`]
    : [hc, `${hi}${lo}${suited ? 'o' : 's'}`, `${hi}${lo}`, `${lo}${hi}${suited ? 's' : 'o'}`]
  const options = shuffle([...new Set(candidates)], rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['hands.notation'],
    prompt: 'How do you write this hand?',
    cards: hand,
    options: options.map((text) => ({ text })),
    answer: options.indexOf(hc),
    explanation: pair
      ? `A pocket pair is written with the rank twice: ${hc}. Pairs are never suited.`
      : `Higher rank first, then "s" for suited or "o" for offsuit: ${hc}.`,
  }
}

/** How many two-card combos make up a hand class. */
export function comboQuiz(rng: Rng): MultipleChoice {
  const hc = pick(ALL_HAND_CLASSES, rng)
  const n = comboCount(hc)
  const options = [4, 6, 12, 16]
  const kind = n === 6 ? 'pocket pair' : n === 4 ? 'suited hand' : 'offsuit hand'
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['hands.combos'],
    prompt: `How many ways can you be dealt ${hc}?`,
    options: options.map((x) => ({ text: `${x} combos` })),
    answer: options.indexOf(n),
    explanation: `Every ${kind} has ${n} combos. Pairs 6, suited hands 4 (one per suit), offsuit hands 12. ${hc.length === 2 ? '' : `All of ${hc.slice(0, 2)} together is 16.`}`.trim(),
  }
}

const FAMILIES: { name: string; hands: string; why: string }[] = [
  { name: 'Pocket pair', hands: '22+', why: 'Two cards of the same rank.' },
  { name: 'Suited connector', hands: '54s, 65s, 76s, 87s, 98s, T9s', why: 'Consecutive ranks, same suit: plays for straights and flushes.' },
  { name: 'Suited ace', hands: 'A2s-A9s', why: 'An ace with a small kicker, same suit: makes the nut flush.' },
  { name: 'Offsuit broadway', hands: 'KQo, KJo, KTo, QJo, QTo, JTo', why: 'Two different-suited cards ten or higher (without an ace here).' },
]

export function handFamily(rng: Rng): MultipleChoice {
  const fam = pick(FAMILIES, rng)
  const hc = pick([...parseRange(fam.hands)], rng)
  const options = shuffle(FAMILIES.map((f) => f.name), rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['hands.families'],
    prompt: 'Which family does this hand belong to?',
    cards: comboOf(hc, rng),
    options: options.map((text) => ({ text })),
    answer: options.indexOf(fam.name),
    explanation: `${hc} is a ${fam.name.toLowerCase()}. ${fam.why}`,
  }
}

/** Folded to you: raise or fold, from the baseline chart. Half the hands are near the edge of the range. */
export function openOrFold(rng: Rng, params: { positions?: OpenPosition[] } = {}): ActionDecision {
  const hero = pick(params.positions ?? OPEN_POSITIONS, rng)
  const inRange = [...RFI[hero]]
  const wider = [...RFI.BTN, ...parseRange('K2o+, Q2o+, J5o+, T6o+, 96o+, 86o+, 75o+, 65o, 54o, 32s+')]
  const nearMiss = [...new Set(wider)].filter((hc) => !RFI[hero].has(hc))
  const hc = rng() < 0.5 ? pick(inRange, rng) : pick(nearMiss, rng)
  return { kind: 'actionDecision', id: '', concepts: ['ranges.open'], hero, spot: 'rfi', hand: comboOf(hc, rng) }
}

/** Someone opened: fold, call or 3-bet. `hands` restricts the deal (e.g. trouble hands). */
export function facingOpen(rng: Rng, params: { spots?: string[]; hands?: string } = {}): ActionDecision {
  const spots = FACING_SPOTS.filter((s) => !params.spots || params.spots.includes(s.id))
  const s = pick(spots, rng)
  let hc: HandClass
  if (params.hands) hc = pick([...parseRange(params.hands)], rng)
  else {
    const bucket = Math.floor(rng() * 3)
    const folds = [...RFI.BTN].filter((h) => facingAction(s, h) === 'fold')
    hc = pick(bucket === 0 ? [...s.threeBet] : bucket === 1 ? [...s.call] : folds, rng)
  }
  return {
    kind: 'actionDecision',
    id: '',
    concepts: params.hands ? ['hands.domination', 'ranges.facing'] : ['ranges.facing'],
    hero: s.hero,
    spot: s.id,
    hand: comboOf(hc, rng),
  }
}

/** Six candidate hands near the edge of a seat's range: which does it open? */
export function rangeCells(rng: Rng, params: { positions?: OpenPosition[] } = {}): RangeCells {
  const position = pick(params.positions ?? (['UTG', 'HJ', 'CO', 'BTN'] as OpenPosition[]), rng)
  const idx = OPEN_POSITIONS.indexOf(position)
  const next = position === 'BTN' ? parseRange('K2o+, Q2o+, J2s+, T2s+, 92s+, 82s+, 72s+, 62s+, 52s+, 42s+, 32s, J7o+, T7o+, 97o+, 87o') : RFI[OPEN_POSITIONS[idx + 1]]
  const prev = idx > 0 ? RFI[OPEN_POSITIONS[idx - 1]] : new Set<string>()
  // In-range hands that the previous (tighter) seat doesn't open are the interesting ones.
  const edgeIn = [...RFI[position]].filter((h) => !prev.has(h))
  const edgeOut = [...next].filter((h) => !RFI[position].has(h))
  const nIn = 1 + Math.floor(rng() * 4)
  const candidates = shuffle([...sample(edgeIn, nIn, rng), ...sample(edgeOut, 6 - nIn, rng)], rng)
  return {
    kind: 'rangeCells',
    id: '',
    concepts: ['ranges.open'],
    prompt: `Which of these hands does the ${POSITION_NAMES[position]} open?`,
    position,
    candidates,
    explanation: `The ${POSITION_NAMES[position]} opens about ${openPercent(position)}% of hands.`,
  }
}

/** Sort seats from tightest to widest opening range. */
export function sortOpenWidth(rng: Rng): SortItems {
  const seats = sample(['UTG', 'HJ', 'CO', 'BTN'] as OpenPosition[], 3 + Math.floor(rng() * 2), rng).sort((a, b) => openPercent(a) - openPercent(b))
  return {
    kind: 'sort',
    id: '',
    concepts: ['ranges.open', 'positions.value'],
    prompt: 'Sort these seats from tightest to widest opening range',
    items: seats.map((p) => POSITION_NAMES[p]),
    topLabel: 'Fewest hands',
    bottomLabel: 'Most hands',
    explanation: `Later seats have fewer players left to act behind them, so they open more: ${seats.map((p) => `${p} ${openPercent(p)}%`).join(', ')}.`,
  }
}

export function openPercentQuiz(rng: Rng): MultipleChoice {
  const seats: OpenPosition[] = ['UTG', 'HJ', 'CO', 'BTN']
  const hero = pick(seats, rng)
  const options = seats.map(openPercent)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['ranges.open'],
    prompt: `Roughly what share of hands does the ${POSITION_NAMES[hero]} open when folded to?`,
    table: { hero },
    options: options.map((x) => ({ text: `About ${x}%` })),
    answer: seats.indexOf(hero),
    explanation: `In our baseline chart: UTG ${options[0]}%, HJ ${options[1]}%, CO ${options[2]}%, BTN ${options[3]}%.`,
  }
}

/** Classic domination matchups: [dominating, dominated]. */
const DOMINATION: [HandClass, HandClass][] = [
  ['AKo', 'AQo'],
  ['AKo', 'KQo'],
  ['AQo', 'AJo'],
  ['AJo', 'ATo'],
  ['KQo', 'KJo'],
  ['KQo', 'QJo'],
  ['AKo', 'AJo'],
  ['AQo', 'QJo'],
]

/** Pick non-overlapping offsuit combos for two classes. */
function dealPair(a: HandClass, b: HandClass, rng: Rng): [[Card, Card], [Card, Card]] {
  const ha = comboOf(a, rng)
  const options = combosOf(b).filter((h) => !h.some((c) => ha.includes(c)))
  return [ha, pick(options, rng)]
}

/** "How often does the dominated hand win?" (equity from the engine, rounded to 5%). */
export function dominationQuiz(rng: Rng): MultipleChoice {
  const [strong, weak] = pick(DOMINATION, rng)
  const [hs, hw] = dealPair(strong, weak, rng)
  const eq = calculateEquity([hs, hw], [], { iterations: 6000, rng: mulberry32(Math.floor(rng() * 2 ** 31)) })
  const weakEq = eq.players[1].equity
  const right = Math.round((weakEq * 100) / 5) * 5
  const options = shuffle([right, right + 20, right + 35, Math.max(5, right - 15)].filter((x, i, a) => a.indexOf(x) === i), rng)
  return {
    kind: 'multipleChoice',
    id: '',
    concepts: ['hands.domination'],
    prompt: `${strong} vs ${weak}, all-in before the flop. About how often does ${weak} win?`,
    options: options.map((x) => ({ text: `About ${x}%` })),
    answer: options.indexOf(right),
    explanation: `${weak} shares a card with ${strong} but has a worse kicker, so it is "dominated": it wins only about ${right}% of the time (${Math.round(weakEq * 100)}% here). That's why weak aces and kings are trouble against strong ranges.`,
  }
}

