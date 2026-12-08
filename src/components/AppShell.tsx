import { NavLink, Outlet } from 'react-router-dom'
import { BoltIcon, DumbbellIcon, FlameIcon, HeartIcon, MapIcon, TrophyIcon, UserIcon } from './icons'

/** Placeholder stats until the progress store lands in Phase 3. */
const stats = { streak: 0, hearts: 5, xpToday: 0, dailyGoal: 20 }

function TopBar() {
  return (
    <header className="shrink-0 border-b-2 border-line bg-bg pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-14 max-w-md items-center justify-between px-4">
        <span className="flex items-center gap-1 font-black text-[#FF9600]" aria-label={`${stats.streak} day streak`}>
          <FlameIcon size={26} /> {stats.streak}
        </span>
        <span className="flex items-center gap-1 font-black text-gold-deep" aria-label={`${stats.xpToday} of ${stats.dailyGoal} XP today`}>
          <BoltIcon size={24} /> {stats.xpToday}/{stats.dailyGoal}
        </span>
        <span className="flex items-center gap-1 font-black text-coral" aria-label={`${stats.hearts} hearts`}>
          <HeartIcon size={26} /> {stats.hearts}
        </span>
      </div>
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
