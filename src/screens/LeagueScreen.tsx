import { TrophyIcon } from '../components/icons'
import { addDays } from '../game/dates'
import { LEAGUE_SIZE, DEMOTE, PROMOTE, playerWeekXp, standings, TIERS, weekEndsAt, weekOf, zoneOf } from '../game/league'
import { formatCountdown } from '../game/path'
import { useNow } from '../lesson/useNow'
import { useProgress } from '../store/progressStore'

const TIER_COLORS = ['#B87333', '#8E9AAF', '#5B8DEF', '#A8B2BD', '#F5B82E', '#5FD4F4']

function TierBadge({ tier, size = 56 }: { tier: number; size?: number }) {
  return (
    <span className="grid place-items-center rounded-2xl border-b-4 border-black/20" style={{ width: size, height: size, background: TIER_COLORS[tier] }} aria-hidden>
      <TrophyIcon size={size * 0.6} />
    </span>
  )
}

function countdown(ms: number): string {
  const days = Math.floor(ms / 86_400_000)
  return days >= 1 ? `${days}d ${Math.floor((ms % 86_400_000) / 3_600_000)}h` : formatCountdown(ms)
}

export function LeagueScreen() {
  const p = useProgress()
  const now = useNow(60_000)
  const weekId = weekOf(now)
  const tier = p.league.tier
  const youXp = playerWeekXp(p.xp.byDay, weekId)
  const rows = standings(weekId, tier, youXp, now)
  const last = p.league.history.at(-1)
  const lastWeek = last && last.weekId === addDays(weekId, -7) ? last : null

  return (
    <div className="py-5">
      <section className="flex items-center gap-4">
        <TierBadge tier={tier} />
        <div className="flex-1">
          <p className="text-xs font-extrabold uppercase tracking-widest text-muted">Practice League</p>
          <h1 className="text-2xl font-black">{TIERS[tier]} League</h1>
          <p className="text-sm font-bold text-muted">Ends in {countdown(weekEndsAt(weekId) - now)}</p>
        </div>
      </section>

      {lastWeek && (
        <p className="mt-4 rounded-2xl border-2 border-gold bg-gold-soft px-4 py-3 font-bold" data-testid="league-result">
          Last week you finished #{lastWeek.rank} in {TIERS[lastWeek.tier]}
          {lastWeek.result === 'promoted' ? ` and moved up to ${TIERS[lastWeek.tier + 1]}!` : lastWeek.result === 'demoted' ? `, dropping to ${TIERS[lastWeek.tier - 1]}.` : '.'}
        </p>
      )}

      <p className="mt-4 text-sm text-muted">
        Top {PROMOTE} move up{tier < TIERS.length - 1 ? ` to ${TIERS[tier + 1]}` : ''}
        {tier > 0 ? `, bottom ${DEMOTE} move down` : ''}. Earn XP from lessons and practice to climb.
      </p>

      <ol className="mt-3 overflow-hidden rounded-2xl border-2 border-line bg-surface" aria-label="This week's standings" data-testid="standings">
        {rows.map((r) => {
          const zone = zoneOf(r.rank, tier)
          const divider =
            (r.rank === PROMOTE && zone === 'promote') || (r.rank === LEAGUE_SIZE - DEMOTE && tier > 0) ? 'border-b-2 border-dashed border-line' : ''
          return (
            <li
              key={r.id}
              className={`flex items-center gap-3 px-3 py-2 ${r.you ? 'bg-felt-soft' : ''} ${divider}`}
              aria-current={r.you ? 'true' : undefined}
              data-you={r.you || undefined}
            >
              <span className={`w-6 text-center font-black tabular-nums ${zone === 'promote' ? 'text-felt' : zone === 'demote' ? 'text-coral' : 'text-muted'}`}>{r.rank}</span>
              <span className="grid size-9 place-items-center rounded-full bg-bg text-xl" aria-hidden>
                {r.avatar}
              </span>
              <span className={`flex-1 truncate font-bold ${r.you ? 'text-felt' : ''}`}>{r.name}</span>
              <span className="font-black tabular-nums text-muted">{r.xp} XP</span>
            </li>
          )
        })}
      </ol>
      <p className="mt-3 text-xs text-muted">Rivals are simulated players with their own weekly habits. XP only: no money, ever.</p>
    </div>
  )
}
