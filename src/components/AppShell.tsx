import { useState } from 'react'
import { Navigate, NavLink, Outlet } from 'react-router-dom'
import { xpToday } from '../game/progress'
import { useProgress } from '../store/progressStore'
import { HeartsSheet } from './HeartsSheet'
import { BoltIcon, DumbbellIcon, FlameIcon, HeartIcon, MapIcon, TrophyIcon, UserIcon } from './icons'

function TopBar() {
  const p = useProgress()
  const stats = {
    streak: p.streak.current,
    hearts: p.settings.heartsEnabled ? p.hearts.count : null,
    xpToday: xpToday(p),
    dailyGoal: p.settings.dailyGoalXp,
  }
  const goalMet = stats.xpToday >= stats.dailyGoal
  const [heartsOpen, setHeartsOpen] = useState(false)
  return (
    <header className="shrink-0 border-b-2 border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <span
          className={`flex items-center gap-1 font-black ${stats.streak ? 'text-[#FF9600]' : 'text-muted grayscale'}`}
          aria-label={`${stats.streak} day streak`}
          data-testid="streak"
        >
          <FlameIcon size={26} /> {stats.streak}
        </span>
        <span className="flex items-center gap-1.5 font-black text-gold-deep" aria-label={`${stats.xpToday} of ${stats.dailyGoal} XP today`} data-testid="daily-xp">
          <BoltIcon size={24} />
          <span className="h-2.5 w-14 overflow-hidden rounded-full bg-line" aria-hidden>
            <span className={`block h-full rounded-full ${goalMet ? 'bg-felt' : 'bg-gold'}`} style={{ width: `${Math.min(100, (stats.xpToday / stats.dailyGoal) * 100)}%` }} />
          </span>
          {stats.xpToday}/{stats.dailyGoal}
        </span>
        <button
          type="button"
          className="-mx-2 flex items-center gap-1 rounded-xl px-2 py-1 font-black text-coral active:bg-coral-soft"
          aria-label={stats.hearts === null ? 'Unlimited hearts' : `${stats.hearts} hearts`}
          aria-haspopup="dialog"
          onClick={() => setHeartsOpen(true)}
          data-testid="hearts"
        >
          <HeartIcon size={26} /> {stats.hearts ?? '∞'}
        </button>
      </div>
      {heartsOpen && <HeartsSheet onClose={() => setHeartsOpen(false)} />}
    </header>
  )
}

const tabs = [
  { to: '/', label: 'Learn', Icon: MapIcon, end: true },
  { to: '/practice', label: 'Practice', Icon: DumbbellIcon, end: false },
  { to: '/league', label: 'League', Icon: TrophyIcon, end: false },
  { to: '/profile', label: 'Profile', Icon: UserIcon, end: false },
]

function BottomNav() {
  return (
    <nav aria-label="Main" className="shrink-0 border-t-2 border-line bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {tabs.map(({ to, label, Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'm-1.5 flex flex-col items-center gap-0.5 rounded-xl border-2 py-1.5 text-xs font-extrabold uppercase tracking-wide',
                  isActive ? 'border-felt bg-felt-soft text-felt' : 'border-transparent text-muted',
                ].join(' ')
              }
            >
              <Icon size={24} />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export function AppShell() {
  const onboarded = useProgress().onboarded
  if (!onboarded) return <Navigate to="/welcome" replace />
  return (
    // App-style layout: header and tab bar are pinned; only the middle scrolls.
    <div className="flex h-dvh flex-col">
      <TopBar />
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mx-auto w-full max-w-md px-4 pb-6">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  )
}
