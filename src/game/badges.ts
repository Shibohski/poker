import { curriculum } from '../content/curriculum'
import type { Progress } from './progress'

/** Achievements. Each is a pure check on progress (plus the session that just ended). */

export type BadgeIcon = 'star' | 'flame' | 'trophy' | 'bolt' | 'moon' | 'dumbbell' | 'spade' | 'heart'

export interface BadgeContext {
  now: number
  /** Milliseconds since the previous session, if there was one. */
  awayMs: number | null
}

export interface BadgeDef {
  id: string
  title: string
  description: string
  icon: BadgeIcon
  earned: (p: Progress, ctx: BadgeContext) => boolean
}

const unitDone = (unitId: string) => (p: Progress) => {
  const unit = curriculum.find((u) => u.id === unitId)!
  return unit.lessons.every((l) => p.lessons[l.id]?.completions)
}

const DAY = 86_400_000

export const BADGES: BadgeDef[] = [
  { id: 'first-hand', title: 'First Hand', description: 'Finish your first lesson', icon: 'spade', earned: (p) => Object.keys(p.lessons).length > 0 },
  { id: 'perfect', title: 'Flawless', description: 'Finish a session with no mistakes', icon: 'star', earned: (p) => p.stats.perfectSessions > 0 },
  { id: 'streak-7', title: 'On a Heater', description: 'Reach a 7-day streak', icon: 'flame', earned: (p) => p.streak.longest >= 7 },
  { id: 'streak-30', title: 'Iron Grinder', description: 'Reach a 30-day streak', icon: 'flame', earned: (p) => p.streak.longest >= 30 },
  { id: 'unit-u1', title: 'Hand Reader', description: 'Complete Unit 1: Hand Rankings', icon: 'trophy', earned: unitDone('u1') },
  { id: 'unit-u2', title: 'Seat Savvy', description: 'Complete Unit 2: Positions & Betting', icon: 'trophy', earned: unitDone('u2') },
  { id: 'unit-u3', title: 'Range Rookie', description: 'Complete Unit 3: Starting Hands', icon: 'trophy', earned: unitDone('u3') },
  { id: 'unit-u4', title: 'Odds Maker', description: 'Complete Unit 4: Pot Odds & Outs', icon: 'trophy', earned: unitDone('u4') },
  { id: 'unit-u5', title: 'Board Reader', description: 'Complete Unit 5: Postflop Basics', icon: 'trophy', earned: unitDone('u5') },
  { id: 'unit-u6', title: 'Bluff Artist', description: 'Complete Unit 6: Bluffing', icon: 'trophy', earned: unitDone('u6') },
  { id: 'unit-u7', title: 'People Reader', description: 'Complete Unit 7: Reading Opponents', icon: 'trophy', earned: unitDone('u7') },
  { id: 'unit-u8', title: 'Steady Hands', description: 'Complete Unit 8: Bankroll & Mindset', icon: 'trophy', earned: unitDone('u8') },
  { id: 'practice-5', title: 'Gym Rat', description: 'Finish 5 practice sessions', icon: 'dumbbell', earned: (p) => p.stats.practiceSessions >= 5 },
  { id: 'xp-500', title: 'Stacking Chips', description: 'Earn 500 XP in total', icon: 'bolt', earned: (p) => p.xp.total >= 500 },
  {
    id: 'night-owl',
    title: 'Night Owl',
    description: 'Finish a session between 10pm and 4am',
    icon: 'moon',
    earned: (_, ctx) => {
      const h = new Date(ctx.now).getHours()
      return h >= 22 || h < 4
    },
  },
  { id: 'comeback', title: 'Comeback Kid', description: 'Return after a week away', icon: 'heart', earned: (_, ctx) => ctx.awayMs !== null && ctx.awayMs >= 7 * DAY },
]

export const badgeById = (id: string): BadgeDef | undefined => BADGES.find((b) => b.id === id)

/** Badges newly earned by `p` that weren't held before. */
export function newlyEarned(p: Progress, ctx: BadgeContext): string[] {
  return BADGES.filter((b) => !p.badges[b.id] && b.earned(p, ctx)).map((b) => b.id)
}
