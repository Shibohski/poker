/** Hearts: 5 max, −1 per wrong answer in a lesson, +1 every 4 hours (or by practising). */

export const MAX_HEARTS = 5
export const REFILL_MS = 4 * 60 * 60 * 1000

export interface HeartsState {
  count: number
  /** When the refill clock last started (only meaningful below max). */
  lastRefillAt: number
}

/** Apply time-based refills up to `now`. */
export function refillHearts(h: HeartsState, now: number): HeartsState {
  if (h.count >= MAX_HEARTS) return { count: MAX_HEARTS, lastRefillAt: now }
  const gained = Math.floor((now - h.lastRefillAt) / REFILL_MS)
  if (gained <= 0) return h
  const count = Math.min(MAX_HEARTS, h.count + gained)
  return { count, lastRefillAt: count === MAX_HEARTS ? now : h.lastRefillAt + gained * REFILL_MS }
}

export function loseHeart(h: HeartsState, now: number): HeartsState {
  const r = refillHearts(h, now)
  if (r.count <= 0) return r
  // Losing the first heart starts the refill clock.
  return { count: r.count - 1, lastRefillAt: r.count === MAX_HEARTS ? now : r.lastRefillAt }
}

export function gainHeart(h: HeartsState, now: number): HeartsState {
  const r = refillHearts(h, now)
  return { count: Math.min(MAX_HEARTS, r.count + 1), lastRefillAt: r.lastRefillAt }
}

/** Milliseconds until the next heart, or null when full. */
export function msUntilNextHeart(h: HeartsState, now: number): number | null {
  const r = refillHearts(h, now)
  if (r.count >= MAX_HEARTS) return null
  return r.lastRefillAt + REFILL_MS - now
}
