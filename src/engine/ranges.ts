import { ACE, type Card, makeCard, parseRank, rankChar, rankOf, type Suit, suitOf } from './cards'

/**
 * Starting-hand classes ("AKs", "AKo", "TT") and ranges of them.
 *
 * Grid convention (the standard range chart): rows and columns run A, K, Q … 2.
 *   diagonal = pairs, above the diagonal = suited, below = offsuit.
 */

export type HandClass = string
export type Range = Set<HandClass>

/** Ranks in grid order: A (14) down to 2. */
export const GRID_RANKS = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2] as const

export const TOTAL_COMBOS = 1326

/** Hand class at a grid cell (row, col), 0-based. */
export function gridCell(row: number, col: number): HandClass {
  const a = rankChar(GRID_RANKS[row])
  const b = rankChar(GRID_RANKS[col])
  if (row === col) return a + b
  return row < col ? a + b + 's' : b + a + 'o'
}

/** All 169 hand classes in grid order (row by row). */
export const ALL_HAND_CLASSES: HandClass[] = GRID_RANKS.flatMap((_, row) => GRID_RANKS.map((__, col) => gridCell(row, col)))

export interface HandClassInfo {
  high: number
  low: number
  pair: boolean
  suited: boolean
}

export function handClassInfo(hc: HandClass): HandClassInfo {
  const high = parseRank(hc[0])
  const low = parseRank(hc[1])
  const pair = high === low
  const suffix = hc.slice(2)
  const valid = high && low && high >= low && (pair ? suffix === '' : suffix === 's' || suffix === 'o')
  if (!valid) throw new Error(`Invalid hand class "${hc}"`)
  return { high, low, pair, suited: suffix === 's' }
}

function classFrom(high: number, low: number, suited: boolean): HandClass {
  if (high === low) return rankChar(high) + rankChar(low)
  return rankChar(high) + rankChar(low) + (suited ? 's' : 'o')
}

/** The class of two specific hole cards, e.g. [As, Ks] → "AKs". */
export function handClassOf(a: Card, b: Card): HandClass {
  const ra = rankOf(a)
  const rb = rankOf(b)
  return classFrom(Math.max(ra, rb), Math.min(ra, rb), suitOf(a) === suitOf(b))
}

/** Every concrete two-card combo of a class: 6 for pairs, 4 suited, 12 offsuit. */
export function combosOf(hc: HandClass): [Card, Card][] {
  const { high, low, pair, suited } = handClassInfo(hc)
  const out: [Card, Card][] = []
  for (let s1 = 0; s1 < 4; s1++) {
    for (let s2 = 0; s2 < 4; s2++) {
      if (pair ? s2 <= s1 : suited ? s1 !== s2 : s1 === s2) continue
      out.push([makeCard(high, s1 as Suit), makeCard(low, s2 as Suit)])
    }
  }
  return out
}

export const comboCount = (hc: HandClass): number => {
  const { pair, suited } = handClassInfo(hc)
  return pair ? 6 : suited ? 4 : 12
}

export function rangeCombos(range: Iterable<HandClass>): number {
  let n = 0
  for (const hc of range) n += comboCount(hc)
  return n
}

/** Share of all 1326 starting combos, 0..1. */
export const rangeFraction = (range: Iterable<HandClass>): number => rangeCombos(range) / TOTAL_COMBOS

const TOKEN = /^([2-9TJQKA])([2-9TJQKA])([so])?(\+)?$/i
const DASH = /^([2-9TJQKA])([2-9TJQKA])([so])?-([2-9TJQKA])([2-9TJQKA])([so])?$/i

/** Expand a single non-dash token like "AK", "AKs", "TT+", "A2s+". */
function expandToken(token: string, out: Range) {
  const m = TOKEN.exec(token)
  if (!m) throw new Error(`Invalid range token "${token}"`)
  const r1 = parseRank(m[1])
  const r2 = parseRank(m[2])
  const high = Math.max(r1, r2)
  const low = Math.min(r1, r2)
  const suffix = m[3]?.toLowerCase()
  const plus = Boolean(m[4])
  if (high === low) {
    if (suffix) throw new Error(`Pairs can't be suited/offsuit: "${token}"`)
    for (let r = low; r <= (plus ? ACE : low); r++) out.add(classFrom(r, r, false))
    return
  }
  const kinds = suffix ? [suffix === 's'] : [true, false]
  for (const suited of kinds) {
    // "A2s+" raises the kicker up to just below the high card.
    for (let k = low; k <= (plus ? high - 1 : low); k++) out.add(classFrom(high, k, suited))
  }
}

function expandDash(token: string, out: Range) {
  const m = DASH.exec(token)
  if (!m) throw new Error(`Invalid range token "${token}"`)
  const [a1, a2, b1, b2] = [m[1], m[2], m[4], m[5]].map(parseRank)
  const sa = m[3]?.toLowerCase()
  const sb = m[6]?.toLowerCase()
  if (sa !== sb) throw new Error(`Both ends must match suitedness: "${token}"`)
  const kinds = sa ? [sa === 's'] : [true, false]
  const [hiA, loA] = [Math.max(a1, a2), Math.min(a1, a2)]
  const [hiB, loB] = [Math.max(b1, b2), Math.min(b1, b2)]

  if (hiA === loA && hiB === loB) {
    // Pair range: "TT-66"
    if (sa) throw new Error(`Pairs can't be suited/offsuit: "${token}"`)
    for (let r = Math.min(hiA, hiB); r <= Math.max(hiA, hiB); r++) out.add(classFrom(r, r, false))
  } else if (hiA === hiB && hiA !== loA && hiB !== loB) {
    // Kicker range: "A5s-A2s"
    for (const suited of kinds) {
      for (let k = Math.min(loA, loB); k <= Math.max(loA, loB); k++) out.add(classFrom(hiA, k, suited))
    }
  } else if (hiA - loA === hiB - loB && hiA !== loA) {
    // Same-gap run: "T9s-76s", "KJo-T8o"
    const gap = hiA - loA
    for (const suited of kinds) {
      for (let h = Math.min(hiA, hiB); h <= Math.max(hiA, hiB); h++) out.add(classFrom(h, h - gap, suited))
    }
  } else {
    throw new Error(`Can't interpret range "${token}"`)
  }
}

/** Parse standard range notation: "22+, A2s+, KTo+, T9s-76s, AJo-ATo". */
export function parseRange(text: string): Range {
  const out: Range = new Set()
  for (const raw of text.split(/[\s,]+/)) {
    const token = raw.trim()
    if (!token) continue
    if (token.includes('-')) expandDash(token, out)
    else expandToken(token, out)
  }
  return out
}

/** Split sorted descending numbers into runs of consecutive values. */
function runs(values: number[]): number[][] {
  const out: number[][] = []
  for (const v of values) {
    const last = out.at(-1)
    if (last && last.at(-1)! - 1 === v) last.push(v)
    else out.push([v])
  }
  return out
}

/** Compact notation for a range, e.g. "TT+, AJs+, KQo". Inverse of parseRange. */
export function formatRange(range: Iterable<HandClass>): string {
  const set = new Set(range)
  const parts: string[] = []

  const pairs = GRID_RANKS.filter((r) => set.has(classFrom(r, r, false)))
  for (const run of runs(pairs)) {
    const [top, bottom] = [run[0], run.at(-1)!]
    const p = (r: number) => classFrom(r, r, false)
    if (run.length === 1) parts.push(p(top))
    else if (top === ACE) parts.push(p(bottom) + '+')
    else parts.push(`${p(top)}-${p(bottom)}`)
  }

  for (const high of GRID_RANKS) {
    for (const suited of [true, false]) {
      const kickers = GRID_RANKS.filter((k) => k < high && set.has(classFrom(high, k, suited)))
      for (const run of runs(kickers)) {
        const [top, bottom] = [run[0], run.at(-1)!]
        const c = (k: number) => classFrom(high, k, suited)
        if (run.length === 1) parts.push(c(top))
        else if (top === high - 1) parts.push(c(bottom) + '+')
        else parts.push(`${c(top)}-${c(bottom)}`)
      }
    }
  }
  return parts.join(', ')
}
