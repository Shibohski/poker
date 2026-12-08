import { Link } from 'react-router-dom'
import { curriculum, type LessonOutline, type UnitOutline } from '../content/curriculum'
import { CheckIcon, LockIcon, StarIcon, TrophyIcon } from '../components/icons'

export type NodeStatus = 'done' | 'current' | 'locked'

/** Horizontal offsets (px) that give the path its winding shape. */
const WIGGLE = [0, 44, 72, 44, 0, -44, -72, -44]

/** Until progress is persisted (Phase 3), only the very first lesson is open. */
function previewStatus(lesson: LessonOutline): NodeStatus {
  return lesson.id === 'u1l1' ? 'current' : 'locked'
}

function LessonNode({ lesson, status, offset }: { lesson: LessonOutline; status: NodeStatus; offset: number }) {
  const isCheckpoint = lesson.kind === 'checkpoint'
  const colors =
    status === 'locked'
      ? 'bg-locked border-locked-deep text-locked-deep'
      : isCheckpoint
        ? 'bg-gold border-gold-deep text-white'
        : 'bg-felt border-felt-deep text-white'
  const icon =
    status === 'locked' ? <LockIcon size={30} /> : isCheckpoint ? <TrophyIcon size={34} /> : status === 'done' ? <CheckIcon size={34} /> : <StarIcon size={34} />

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
    <li className="flex justify-center" style={{ transform: `translateX(${offset}px)` }}>
      {status === 'locked' ? (
        <span aria-label={`${lesson.title} (locked)`} role="img">
          {circle}
        </span>
      ) : (
        <Link to={`/lesson/${lesson.id}`} aria-label={`Start lesson: ${lesson.title}`} className="rounded-full active:translate-y-1">
          {circle}
        </Link>
      )}
    </li>
  )
}

function UnitSection({ unit }: { unit: UnitOutline }) {
  return (
    <section aria-labelledby={`${unit.id}-title`} className="mt-5">
      <div className="rounded-2xl border-b-4 border-felt-deep bg-felt p-4 text-white">
        <p className="text-xs font-extrabold uppercase tracking-widest opacity-80">Unit {unit.number}</p>
        <h2 id={`${unit.id}-title`} className="text-xl font-black">
          {unit.title}
        </h2>
        <p className="mt-0.5 text-sm font-semibold opacity-90">{unit.description}</p>
      </div>
      <ol className="mt-12 flex flex-col gap-6 pb-2">
        {unit.lessons.map((lesson, i) => (
          <LessonNode key={lesson.id} lesson={lesson} status={previewStatus(lesson)} offset={WIGGLE[i % WIGGLE.length]} />
        ))}
      </ol>
    </section>
  )
}

export function PathScreen() {
  const available = curriculum.filter((u) => u.available)
  const upcoming = curriculum.filter((u) => !u.available)
  return (
    <div>
      {available.map((unit) => (
        <UnitSection key={unit.id} unit={unit} />
      ))}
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
    </div>
  )
}
