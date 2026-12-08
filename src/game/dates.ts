/** Calendar helpers in the player's local time zone ("today" means their today). */

export type DateKey = string // 'YYYY-MM-DD'

export function dateKey(at: number | Date = Date.now()): DateKey {
  const d = new Date(at)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function keyToUtc(key: DateKey): number {
  const [y, m, d] = key.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}

/** Whole calendar days from a to b (b later → positive). DST-safe. */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((keyToUtc(b) - keyToUtc(a)) / 86_400_000)
}

export function addDays(key: DateKey, days: number): DateKey {
  const t = new Date(keyToUtc(key) + days * 86_400_000)
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`
}

/** The last `n` date keys ending today, oldest first. */
export function lastDays(n: number, today: DateKey): DateKey[] {
  return Array.from({ length: n }, (_, i) => addDays(today, i - (n - 1)))
}
