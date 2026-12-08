import { Link } from 'react-router-dom'
import { curriculum, type LessonOutline, type UnitOutline } from '../content/curriculum'
import { useState } from 'react'
import { buttonClass } from '../components/buttonClass'
import { CheckIcon, DumbbellIcon, LockIcon, StarIcon, TrophyIcon } from '../components/icons'
import { dateKey } from '../game/dates'
import { lessonStatuses, type NodeStatus, unitStatus } from '../game/path'
import { type Progress, xpToday } from '../game/progress'
import { fadingConcepts } from '../game/srs'
import { streakAtRisk } from '../game/streak'
import { lessonNeedsReview } from '../lesson/practice'
import { useNow } from '../lesson/useNow'
import { useProgress } from '../store/progressStore'

/** One in-app nudge at a time, most urgent first. */
function reminderFor(p: Progress, now: number): { text: string; cta?: { to: string; label: string } } | null {
  if (p.settings.heartsEnabled && p.hearts.count === 0) return { text: 'Out of hearts. A practice session earns one back right away.', cta: { to: '/practice', label: 'Practice' } }
  if (streakAtRisk(p.streak, dateKey(now))) {
    const need = Math.max(0, p.settings.dailyGoalXp - xpToday(p, now))
    return { text: `Your ${p.streak.current}-day streak is at risk! Earn ${need} more XP today to keep it.` }
  }
  const fading = fadingConcepts(p.concepts, now).length
  if (fading) return { text: `${fading} skill${fading === 1 ? ' is' : 's are'} fading. A quick practice brings ${fading === 1 ? 'it' : 'them'} back.`, cta: { to: '/practice', label: 'Review' } }
  return null
}

function Reminder({ progress, now }: { progress: Progress; now: number }) {
  const [dismissed, setDismissed] = useState<string | null>(null)
  const r = reminderFor(progress, now)
  if (!r || dismissed === r.text) return null
  return (
    <div className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-gold bg-gold-soft px-3 py-2.5" role="status" data-testid="reminder">
      <p className="flex-1 text-sm font-bold">{r.text}</p>
      {r.cta && (
        <Link to={r.cta.to} className="shrink-0 rounded-xl border-2 border-b-4 border-gold-deep bg-gold px-3 py-1 text-xs font-black uppercase text-ink">
          {r.cta.label}
        </Link>
      )}
      <button type="button" aria-label="Dismiss reminder" onClick={() => setDismissed(r.text)} className="shrink-0 px-1 text-lg font-black text-muted">
        ×
      </button>
    </div>
  )
}

/** Horizontal offsets (px) that give the path its winding shape. */
const WIGGLE = [0, 44, 72, 44, 0, -44, -72, -44]

function LessonNode({ lesson, status, offset, review }: { lesson: LessonOutline; status: NodeStatus; offset: number; review?: boolean }) {
  const isCheckpoint = lesson.kind === 'checkpoint'
  const colors =
    status === 'locked'
      ? 'bg-locked border-locked-deep text-locked-deep'
      : review
        ? 'bg-gold-soft border-gold-deep text-gold-deep'
        : isCheckpoint
        ? 'bg-gold border-gold-deep text-white'
        : 'bg-felt border-felt-deep text-white'
  const icon =
    status === 'locked' ? <LockIcon size={30} /> : review ? <DumbbellIcon size={34} /> : isCheckpoint ? <TrophyIcon size={34} /> : status === 'done' ? <CheckIcon size={34} /> : <StarIcon size={34} />

  const circle = (
    <span className={`relative grid size-18 place-items-center rounded-full border-b-[6px] ${colors}`}>
      {status === 'current' && (
        <span className="absolute -top-11 animate-bounce whitespace-nowrap rounded-xl border-2 border-line bg-surface px-3 py-1 text-sm font-black uppercase text-felt">
          Start
        </span>
      )}
      {icon}
    </span>
  )

  return (
    // The current node's "Start" bubble needs head-room so it doesn't overlap the node above.
    <li className={`flex justify-center ${status === 'current' ? 'pt-8 first:pt-0' : ''}`} style={{ transform: `translateX(${offset}px)` }}>
      {status === 'locked' ? (
        <span aria-label={`${lesson.title} (locked)`} role="img">
          {circle}
        </span>
      ) : (
        <Link
          to={`/lesson/${lesson.id}`}
          aria-label={`${review ? 'Review' : status === 'done' ? 'Replay' : 'Start'} lesson: ${lesson.title}`}
          className="rounded-full active:translate-y-1"
          data-status={review ? 'review' : status}
        >
          {circle}
        </Link>
      )}
    </li>
  )
}

function UnitSection({ unit, statuses, review }: { unit: UnitOutline; statuses: Record<string, NodeStatus>; review: (id: string) => boolean }) {
  const status = unitStatus(unit, statuses)
  const checkpoint = unit.lessons.find((l) => l.kind === 'checkpoint')
  const banner = status === 'locked' ? 'border-locked-deep bg-locked text-ink/70' : 'border-felt-deep bg-felt text-white'
  return (
    <section aria-labelledby={`${unit.id}-title`} className="mt-5" data-unit-status={status}>
      <div className={`rounded-2xl border-b-4 p-4 ${banner}`}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-widest opacity-80">Unit {unit.number}</p>
            <h2 id={`${unit.id}-title`} className="text-xl font-black">
              {unit.title}
            </h2>
          </div>
          {status !== 'done' && checkpoint && (
            <Link
              to={`/lesson/${checkpoint.id}?testout=1`}
              aria-label={`Test out of unit ${unit.number}`}
              className={`shrink-0 rounded-xl border-2 border-b-4 px-3 py-1.5 text-xs font-black uppercase tracking-wide active:translate-y-px ${status === 'locked' ? 'border-locked-deep bg-surface text-ink/70' : 'border-felt-deep bg-white/15 text-white'}`}
            >
              Test out
            </Link>
          )}
        </div>
        <p className="mt-0.5 text-sm font-semibold opacity-90">{unit.description}</p>
      </div>
      <ol className="mt-12 flex flex-col gap-6 pb-2">
        {unit.lessons.map((lesson, i) => (
          <LessonNode
            key={lesson.id}
            lesson={lesson}
            status={statuses[lesson.id]}
            review={statuses[lesson.id] === 'done' && review(lesson.id)}
            offset={WIGGLE[i % WIGGLE.length]}
          />
        ))}
      </ol>
    </section>
  )
}

export function PathScreen() {
  const progress = useProgress()
  const now = useNow(60_000)
  const statuses = lessonStatuses(progress.lessons)
  // A finished lesson "cracks" when its skills fade: a cue to review.
  const review = (id: string) => lessonNeedsReview(id, progress.concepts, now)
  const available = curriculum.filter((u) => u.available)
  const upcoming = curriculum.filter((u) => !u.available)
  return (
    <div>
      <Reminder progress={progress} now={now} />
      {available.map((unit) => (
        <UnitSection key={unit.id} unit={unit} statuses={statuses} review={review} />
      ))}
      {upcoming.length > 0 ? (
        <section className="mt-8 rounded-2xl border-2 border-dashed border-line p-4">
          <h2 className="text-sm font-extrabold uppercase tracking-widest text-muted">Coming later</h2>
          <ul className="mt-2 space-y-1.5">
            {upcoming.map((u) => (
              <li key={u.id} className="flex items-baseline gap-2 text-muted">
                <span className="font-black">{u.number}.</span>
                <span className="font-bold">{u.title}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <section className="mt-8 rounded-2xl border-2 border-dashed border-line p-4 text-center" data-testid="path-end">
          <h2 className="font-black">End of the path</h2>
          <p className="mt-1 text-sm text-muted">Keep your skills sharp with Practice, and put them to work in a match.</p>
          <div className="mt-3 flex justify-center gap-2">
            <Link to="/practice" className={buttonClass('ghost', false, '!min-h-10 !py-2 !text-sm')}>
              Practice
            </Link>
            <Link to="/practice/play" className={buttonClass('primary', false, '!min-h-10 !py-2 !text-sm')}>
              Play a match
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}
