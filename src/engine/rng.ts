/** Seeded pseudo-random numbers so exercises and tests are reproducible. */

export type Rng = () => number

/** mulberry32: tiny, fast, good enough for card games (not for cryptography). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Integer in [0, max). */
export const randomInt = (rng: Rng, max: number): number => Math.floor(rng() * max)

/** In-place Fisher–Yates shuffle; returns the same array. */
export function shuffle<T>(items: T[], rng: Rng): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(rng, i + 1)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}

/** Draw `n` distinct items without modifying the input. */
export function sample<T>(items: readonly T[], n: number, rng: Rng): T[] {
  if (n > items.length) throw new Error(`Cannot sample ${n} from ${items.length}`)
  const copy = items.slice()
  for (let i = 0; i < n; i++) {
    const j = i + randomInt(rng, copy.length - i)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, n)
}

export const pick = <T>(items: readonly T[], rng: Rng): T => items[randomInt(rng, items.length)]
