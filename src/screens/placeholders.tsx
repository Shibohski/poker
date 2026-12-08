import { Link, useParams } from 'react-router-dom'
import { ComingSoon } from '../components/ComingSoon'
import { buttonClass } from '../components/buttonClass'
import { DumbbellIcon, GearIcon, SpadeIcon, TrophyIcon, UserIcon } from '../components/icons'
import { curriculum } from '../content/curriculum'

export function PracticeScreen() {
  return (
    <ComingSoon
      icon={<DumbbellIcon size={40} />}
      title="Practice"
      phase="Phase 5"
      items={[
        'Review sessions built from your weakest concepts (spaced repetition)',
        'Earn a heart back for every practice session',
        'Endless engine-generated drills: never the same hand twice',
      ]}
    />
  )
}

export function LeagueScreen() {
  return (
    <ComingSoon
      icon={<TrophyIcon size={40} />}
      title="Practice League"
      phase="Phase 5"
      items={[
        'Weekly bracket against 14 simulated rivals',
        'Top 3 promote: Penny → Nickel → Quarter → Silver → Gold → Diamond',
        'XP only. No money, ever.',
      ]}
    />
  )
}

export function ProfileScreen() {
  return (
    <>
      <div className="mt-4 flex justify-end">
        <Link to="/settings" aria-label="Settings" className="rounded-xl p-2 text-muted hover:bg-line">
          <GearIcon size={26} />
        </Link>
      </div>
      <ComingSoon
        icon={<UserIcon size={40} />}
        title="Your profile"
        phase="Phase 3 & 5"
        items={['Level and total XP', 'Streak calendar and 7-day XP chart', 'Badges you have earned']}
      />
    </>
  )
}

export function SettingsScreen() {
  return (
    <ComingSoon
      icon={<GearIcon size={40} />}
      title="Settings"
      phase="Phase 5"
      items={['Daily XP goal', 'Hearts on/off', 'Sound and 4-color deck', 'Export / import your progress']}
    />
  )
}

/** Full-screen lesson route (no tab bar). The lesson player arrives in Phase 2. */
export function LessonScreen() {
  const { lessonId } = useParams()
  const lesson = curriculum.flatMap((u) => u.lessons).find((l) => l.id === lessonId)
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col px-4 py-4">
      <div className="flex items-center gap-3">
        <Link to="/" aria-label="Close lesson" className="text-3xl font-black leading-none text-muted">
          ×
        </Link>
        <div className="h-4 flex-1 rounded-full bg-line" />
      </div>
      <div className="flex-1">
        <ComingSoon
          icon={<SpadeIcon size={40} />}
          title={lesson?.title ?? 'Lesson not found'}
          phase="Phase 2"
          items={['Multiple choice, pick-the-best-hand, hand-vs-hand and build-the-hand exercises', 'Missed questions come back at the end']}
        />
      </div>
      <Link to="/" className={buttonClass('primary', true)}>
        Back to path
      </Link>
    </div>
  )
}

export function NotFoundScreen() {
  return (
    <div className="mx-auto max-w-md px-4 py-16 text-center">
      <h1 className="text-3xl font-black">Misdeal!</h1>
      <p className="mt-2 text-muted">That page isn&apos;t in the deck.</p>
      <Link to="/" className={buttonClass('primary', false, 'mt-6')}>
        Back to the table
      </Link>
    </div>
  )
}
