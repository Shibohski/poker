import { Link } from 'react-router-dom'
import { Bandit } from '../components/Bandit'
import { BoltIcon, DumbbellIcon, FlameIcon, GearIcon, HeartIcon, LockIcon, MoonIcon, SpadeIcon, StarIcon, TrophyIcon } from '../components/icons'
import { XpChart } from '../components/XpChart'
import { BADGES, type BadgeIcon } from '../game/badges'
import { addDays, dateKey, lastDays } from '../game/dates'
import { TIERS } from '../game/league'
import { levelInfo } from '../game/levels'
import { useNow } from '../lesson/useNow'
import { useProgress } from '../store/progressStore'

const ICONS: Record<BadgeIcon, (p: { size?: number }) => React.ReactElement> = {
  star: StarIcon,
  flame: FlameIcon,
  trophy: TrophyIcon,
  bolt: BoltIcon,
  moon: MoonIcon,
  dumbbell: DumbbellIcon,
  spade: SpadeIcon,
  heart: HeartIcon,
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const dayLabel = (key: string) => {
  const [y, m, d] = key.split('-').map(Number)
  return WEEKDAY[new Date(y, m - 1, d).getDay()]
}

function Tile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border-2 border-line bg-surface px-3 py-2.5">
      <p className="text-xl font-black tabular-nums">{value}</p>
      <p className="text-xs font-bold text-muted">{label}</p>
    </div>
  )
}

/** Last 5 weeks, Monday-first: goal met (flame), frozen (blue), today outlined. */
function StreakCalendar({ goalDays, frozen, today }: { goalDays: string[]; frozen: string[]; today: string }) {
  const [y, m, d] = today.split('-').map(Number)
  const dow = (new Date(y, m - 1, d).getDay() + 6) % 7
  const start = addDays(today, -dow - 28)
  const days = Array.from({ length: 35 }, (_, i) => addDays(start, i))
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] font-extrabold uppercase text-muted" aria-hidden>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((x, i) => (
          <span key={i}>{x}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5" role="list" aria-label="Streak calendar, last 5 weeks">
        {days.map((day) => {
          const met = goalDays.includes(day)
          const froze = frozen.includes(day)
          const future = day > today
          const cls = met ? 'bg-[#FFE7C2] border-[#FF9600]' : froze ? 'bg-sky-soft border-sky' : 'bg-bg border-line'
          return (
            <span
              key={day}
              role="listitem"
              aria-label={`${day}: ${met ? 'goal met' : froze ? 'streak freeze' : future ? 'upcoming' : 'no goal'}`}
              className={`grid aspect-square place-items-center rounded-lg border-2 text-[11px] font-black ${cls} ${day === today ? 'ring-2 ring-ink/50' : ''} ${future ? 'opacity-40' : ''}`}
            >
              {met ? <FlameIcon size={16} /> : Number(day.slice(8))}
            </span>
          )
        })}
      </div>
      <p className="mt-2 flex gap-4 text-xs font-bold text-muted">
        <span className="flex items-center gap-1">
          <span className="size-3 rounded border-2 border-[#FF9600] bg-[#FFE7C2]" /> Goal met
        </span>
        <span className="flex items-center gap-1">
          <span className="size-3 rounded border-2 border-sky bg-sky-soft" /> Freeze used
        </span>
      </p>
    </div>
  )
}

export function ProfileScreen() {
  const p = useProgress()
  const now = useNow(60_000)
  const today = dateKey(now)
  const lvl = levelInfo(p.xp.total)
  const days = lastDays(7, today).map((key) => ({ key, label: dayLabel(key), xp: p.xp.byDay[key] ?? 0 }))
  const lessonsDone = Object.values(p.lessons).filter((l) => l.completions).length
  const accuracy = p.stats.answers ? Math.round((p.stats.correct / p.stats.answers) * 100) : 0
  const earned = BADGES.filter((b) => p.badges[b.id]).length

  return (
    <div className="space-y-6 py-5">
      <section className="flex items-center gap-4">
        <Bandit size={84} />
        <div className="flex-1">
          <h1 className="text-2xl font-black">Your profile</h1>
          <p className="font-bold text-gold-deep" data-testid="level">
            Level {lvl.level} · {p.xp.total} XP
          </p>
          <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="Progress to next level" aria-valuenow={lvl.into} aria-valuemax={lvl.span}>
            <div className="h-full rounded-full bg-gold" style={{ width: `${lvl.progress * 100}%` }} />
          </div>
          <p className="mt-0.5 text-xs font-bold text-muted">
            {lvl.span - lvl.into} XP to level {lvl.level + 1}
          </p>
        </div>
        <Link to="/settings" aria-label="Settings" className="self-start rounded-xl p-2 text-muted hover:bg-line">
          <GearIcon size={26} />
        </Link>
      </section>

      <section className="grid grid-cols-2 gap-2.5">
        <Tile label={`Day streak (best ${p.streak.longest})`} value={p.streak.current} />
        <Tile label="Lessons completed" value={lessonsDone} />
        <Tile label="Answer accuracy" value={`${accuracy}%`} />
        <Tile label="League" value={TIERS[p.league.tier]} />
      </section>

      <section>
        <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">Last 7 days</h2>
        <div className="rounded-2xl border-2 border-line bg-surface p-3">
          <XpChart days={days} goal={p.settings.dailyGoalXp} />
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">Streak</h2>
        <div className="rounded-2xl border-2 border-line bg-surface p-3">
          <StreakCalendar goalDays={p.goalDays} frozen={p.streak.frozenDates} today={today} />
          {p.streak.freezes > 0 && <p className="mt-2 text-sm font-bold text-sky">{p.streak.freezes} streak freeze{p.streak.freezes > 1 ? 's' : ''} ready</p>}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">
          Badges · {earned}/{BADGES.length}
        </h2>
        <ul className="grid grid-cols-3 gap-2.5" data-testid="badges">
          {BADGES.map((b) => {
            const has = Boolean(p.badges[b.id])
            const Icon = ICONS[b.icon]
            return (
              <li
                key={b.id}
                className={`flex flex-col items-center rounded-2xl border-2 px-2 py-3 text-center ${has ? 'border-gold bg-gold-soft' : 'border-line bg-surface'}`}
                aria-label={`${b.title}: ${b.description}${has ? ' (earned)' : ' (locked)'}`}
                data-earned={has}
              >
                <span className={`grid size-11 place-items-center rounded-full ${has ? 'bg-surface' : 'bg-line text-muted'}`}>{has ? <Icon size={26} /> : <LockIcon size={20} />}</span>
                <span className="mt-1.5 text-xs font-black leading-tight">{b.title}</span>
                <span className="mt-0.5 text-[10px] leading-tight text-muted">{b.description}</span>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
