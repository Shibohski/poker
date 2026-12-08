import { addDays, type DateKey, dateKey } from './dates'
import { mulberry32, sample } from '../engine/rng'

/**
 * Simulated weekly league. Rivals are generated from a seed (week + tier), so they are
 * the same every time the screen opens, and their XP grows through the week following
 * a personality: steady grinders, weekend warriors, slackers and bursty players.
 * Top 3 promote, bottom 3 demote. XP only; no money.
 */

export const TIERS = ['Penny', 'Nickel', 'Quarter', 'Silver', 'Gold', 'Diamond'] as const
export const LEAGUE_SIZE = 15
export const PROMOTE = 3
export const DEMOTE = 3

const NAMES = [
  'RiverRat', 'NitNora', 'BluffBaron', 'AceyDeucy', 'FlopFrog', 'ChipLeader', 'SlowRollSam', 'TiltTina', 'PocketRockets', 'GutshotGus',
  'CheckRaiseKai', 'FishyFiona', 'SuitedSue', 'NutsNick', 'BubbleBoy', 'DonkDave', 'OuterNoah', 'ShortStackSy', 'ButtonBella', 'LimpLarry',
  'SnapCallSol', 'TurnTessa', 'KickerKim', 'RunItTwice', 'SetMinerSal', 'BigBlindBo', 'FoldEquity', 'MuckMaya', 'StraddleStu', 'ValueVal',
  'OverbetOli', 'GrinderGwen', 'TableCaptain', 'WheelWendy', 'BroadwayBea', 'HeroCallHal', 'CoolerCole', 'SevenDeuce', 'LuckyLuz', 'ThinValueTed',
]
const AVATARS = ['🦊', '🐻', '🐼', '🦉', '🐸', '🐯', '🐨', '🦁', '🐧', '🐙', '🦄', '🐢', '🐝', '🐳', '🦔', '🐮']

export type RivalStyle = 'grinder' | 'weekend' | 'slacker' | 'burst'
const STYLES: RivalStyle[] = ['grinder', 'grinder', 'weekend', 'slacker', 'burst']

export interface Rival {
  id: string
  name: string
  avatar: string
  style: RivalStyle
  /** XP earned each day of the week (Mon..Sun). */
  daily: number[]
}

export interface LeagueRecord {
  weekId: DateKey
  tier: number
  rank: number
  result: 'promoted' | 'demoted' | 'stayed'
}

export interface LeagueState {
  weekId: DateKey | null
  tier: number
  history: LeagueRecord[]
}

export const emptyLeague = (): LeagueState => ({ weekId: null, tier: 0, history: [] })

/** Monday (local) of the week containing `now`. */
export function weekOf(now: number): DateKey {
  const d = new Date(now)
  const dow = (d.getDay() + 6) % 7 // Mon = 0
  return addDays(dateKey(d), -dow)
}

/** Local midnight at the end of the week. */
export function weekEndsAt(weekId: DateKey): number {
  const [y, m, d] = addDays(weekId, 7).split('-').map(Number)
  return new Date(y, m - 1, d).getTime()
}

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

export function rivalsFor(weekId: DateKey, tier: number): Rival[] {
  const rng = mulberry32(hash(`${weekId}:${tier}`))
  const names = sample(NAMES, LEAGUE_SIZE - 1, rng)
  // Higher tiers are tougher: weekly targets grow ~45% per tier.
  const base = 55 * 1.45 ** tier
  return names.map((name, i) => {
    const style = STYLES[Math.floor(rng() * STYLES.length)]
    const target = base * (0.4 + rng() * 1.3)
    const daily = Array.from({ length: 7 }, (_, day) => {
      const shape = {
        grinder: 1,
        weekend: day >= 5 ? 2.6 : 0.35,
        slacker: rng() < 0.5 ? 0 : 0.6,
        burst: rng() < 0.6 ? 0 : 2.4,
      }[style]
      return Math.round(((target / 7) * shape * (0.6 + rng() * 0.8)) / 5) * 5
    })
    return { id: `r${i}`, name, avatar: AVATARS[Math.floor(rng() * AVATARS.length)], style, daily }
  })
}

/** A rival's XP so far this week (today's XP accrues through the day). */
export function rivalXp(r: Rival, weekId: DateKey, now: number): number {
  const start = new Date(weekEndsAt(weekId) - 7 * 86_400_000)
  let total = 0
  for (let day = 0; day < 7; day++) {
    const dayStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() + day).getTime()
    const dayEnd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + day + 1).getTime()
    if (now >= dayEnd) total += r.daily[day]
    else if (now > dayStart) total += Math.round((r.daily[day] * (now - dayStart)) / (dayEnd - dayStart) / 5) * 5
  }
  return total
}

export function playerWeekXp(byDay: Record<DateKey, number>, weekId: DateKey): number {
  let total = 0
  for (let i = 0; i < 7; i++) total += byDay[addDays(weekId, i)] ?? 0
  return total
}

export interface Standing {
  id: string
  name: string
  avatar: string
  xp: number
  you: boolean
  rank: number
}

export function standings(weekId: DateKey, tier: number, youXp: number, now: number): Standing[] {
  const rows = [
    ...rivalsFor(weekId, tier).map((r) => ({ id: r.id, name: r.name, avatar: r.avatar, xp: rivalXp(r, weekId, now), you: false })),
    { id: 'you', name: 'You', avatar: '🦝', xp: youXp, you: true },
  ]
  // Ties go to the player (they earned it in real time).
  rows.sort((a, b) => b.xp - a.xp || Number(b.you) - Number(a.you) || a.name.localeCompare(b.name))
  return rows.map((r, i) => ({ ...r, rank: i + 1 }))
}

export function zoneOf(rank: number, tier: number): 'promote' | 'demote' | 'safe' {
  if (rank <= PROMOTE && tier < TIERS.length - 1) return 'promote'
  if (rank > LEAGUE_SIZE - DEMOTE && tier > 0) return 'demote'
  return 'safe'
}

/**
 * Close out a finished week (if any) and move into the current one. A week with no XP
 * from the player doesn't count: no promotion or demotion.
 */
export function settleLeague(league: LeagueState, byDay: Record<DateKey, number>, now: number): LeagueState {
  const current = weekOf(now)
  if (league.weekId === current) return league
  if (!league.weekId) return { ...league, weekId: current }
  const youXp = playerWeekXp(byDay, league.weekId)
  if (youXp === 0) return { ...league, weekId: current }
  const final = standings(league.weekId, league.tier, youXp, weekEndsAt(league.weekId) - 1)
  const rank = final.find((s) => s.you)!.rank
  const zone = zoneOf(rank, league.tier)
  const tier = league.tier + (zone === 'promote' ? 1 : zone === 'demote' ? -1 : 0)
  const result: LeagueRecord['result'] = zone === 'promote' ? 'promoted' : zone === 'demote' ? 'demoted' : 'stayed'
  return { weekId: current, tier, history: [...league.history, { weekId: league.weekId, tier: league.tier, rank, result }].slice(-20) }
}
