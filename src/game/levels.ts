/**
 * Levels from total XP. Level 2 needs 60 XP; each later level needs 25% more than the one before
 * (rounded to 5 XP): 60, 75, 95, 115, 145, …
 */

const FIRST_STEP = 60
const GROWTH = 1.25

/** Total XP needed to reach `level` (level 1 = 0). */
export function xpForLevel(level: number): number {
  let total = 0
  let step = FIRST_STEP
  for (let l = 1; l < level; l++) {
    total += Math.round(step / 5) * 5
    step *= GROWTH
  }
  return total
}

export interface LevelInfo {
  level: number
  /** XP earned inside the current level. */
  into: number
  /** XP span of the current level. */
  span: number
  progress: number
}

export function levelInfo(totalXp: number): LevelInfo {
  let level = 1
  while (xpForLevel(level + 1) <= totalXp) level++
  const start = xpForLevel(level)
  const span = xpForLevel(level + 1) - start
  return { level, into: totalXp - start, span, progress: (totalXp - start) / span }
}
