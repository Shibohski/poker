import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Bandit } from '../components/Bandit'
import { buttonClass } from '../components/buttonClass'
import { SpadeIcon } from '../components/icons'
import { Confetti } from '../components/Confetti'
import { conceptLabel } from '../content/concepts'
import { playSound } from '../game/sound'
import { FADING, weakest } from '../game/srs'
import type { Rewards } from '../game/progress'
import { LessonComplete } from '../lesson/LessonComplete'
import { LessonPlayer, type LessonSummary } from '../lesson/LessonPlayer'
import { buildPractice } from '../lesson/practice'
import { RewardList } from '../lesson/SessionScreens'
import { useNow } from '../lesson/useNow'
import { useProgress, useProgressStore } from '../store/progressStore'

function StrengthBar({ value }: { value: number }) {
  const pct = Math.round(value * 100)
  const fading = value < FADING
  return (
    <span className="flex items-center gap-2" aria-label={`${pct}% strength${fading ? ', fading' : ''}`}>
      <span className="h-2.5 w-24 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className={`block h-full rounded-full ${fading ? 'bg-gold' : 'bg-felt'}`} style={{ width: `${Math.max(4, pct)}%` }} />
      </span>
      <span className="w-9 text-right text-sm font-black tabular-nums text-muted">{pct}%</span>
    </span>
  )
}

/** Link to the play-vs-bot lobby. */
function PlayCard() {
  return (
    <Link to="/practice/play" className="mt-6 flex items-center gap-3 rounded-2xl border-2 border-b-4 border-line bg-surface p-4 text-left active:translate-y-0.5" data-testid="play-card">
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-felt text-gold" aria-hidden>
        <SpadeIcon size={26} />
      </span>
      <span>
        <span className="block font-black">Play a match</span>
        <span className="block text-sm text-muted">5 hands against a bot, with Bandit coaching each decision.</span>
      </span>
    </Link>
  )
}

/** The Practice tab: skill strengths and a button to start a review. */
export function PracticeScreen() {
  const p = useProgress()
  const now = useNow(60_000)
  const anyDone = Object.values(p.lessons).some((l) => l.completions)
  const skills = weakest(p.concepts, now)
  const fading = skills.filter((s) => s.strength < FADING).length

  if (!anyDone) {
    return (
      <section className="mt-8 text-center">
        <Bandit mood="thinking" size={120} />
        <h1 className="mt-3 text-2xl font-black">Practice</h1>
        <p className="mt-2 text-muted">Finish your first lesson and Bandit will build review sessions from the skills you need most.</p>
        <Link to="/" className={buttonClass('primary', false, 'mt-6')}>
          Go to lessons
        </Link>
        <PlayCard />
      </section>
    )
  }

  return (
    <div className="py-5">
      <section className="flex items-center gap-4 rounded-3xl border-2 border-line bg-surface p-4">
        <Bandit mood={fading ? 'thinking' : 'happy'} size={88} />
        <div>
          <h1 className="text-2xl font-black">Practice</h1>
          <p className="text-sm text-muted">
            {fading ? `${fading} skill${fading === 1 ? ' is' : 's are'} fading. ` : 'Everything is fresh. '}10 quick questions from your weakest skills. Never costs hearts, earns one back.
          </p>
        </div>
      </section>
      <Link to="/practice/session" className={buttonClass('primary', true, 'mt-4')}>
        Start practice
      </Link>
      <h2 className="mt-6 mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">Your skills</h2>
      <ul className="divide-y-2 divide-line rounded-2xl border-2 border-line bg-surface" data-testid="skills">
        {skills.map((s) => (
          <li key={s.concept} className="flex items-center justify-between gap-3 px-4 py-3">
            <span className="font-bold">
              {conceptLabel(s.concept)}
              {s.strength < FADING && <span className="ml-2 rounded-full bg-gold-soft px-2 py-0.5 text-xs font-black uppercase text-gold-deep">Review</span>}
            </span>
            <StrengthBar value={s.strength} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">Strength fades over time and grows each time you answer correctly after a break (spaced repetition).</p>
      <PlayCard />
    </div>
  )
}

/** A full-screen practice session. */
export function PracticeSessionScreen() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const p = useProgress()
  const recordAnswer = useProgressStore((s) => s.recordAnswer)
  const completeSession = useProgressStore((s) => s.completeSession)
  const [session] = useState(() => buildPractice(p.lessons, p.concepts, Date.now(), Number(params.get('seed')) || Math.floor(Math.random() * 2 ** 31)))
  const [done, setDone] = useState<{ summary: LessonSummary; rewards: Rewards } | null>(null)
  const { soundOn, fourColorDeck } = p.settings
  const testSeed = params.get('seed')
  // Test hook: with an explicit ?seed, expose the built items so end-to-end tests can answer them.
  useEffect(() => {
    if (testSeed) (window as unknown as { __feltItems?: unknown }).__feltItems = session.items
  }, [testSeed, session.items])

  if (!session.items.length) return <Navigate to="/practice" replace />

  if (done) {
    return (
      <>
        <Confetti />
        <LessonComplete
          title={`Focus: ${session.focus.map(conceptLabel).join(', ')}`}
          heading={done.summary.mistakes ? 'Practice complete!' : 'Perfect practice!'}
          summary={done.summary}
          xp={done.rewards.xp.total}
          hero={<Bandit mood="celebrate" size={140} />}
          extra={<RewardList rewards={done.rewards} freezes={p.streak.freezes} />}
          onContinue={() => navigate('/practice')}
        />
      </>
    )
  }

  return (
    <LessonPlayer
      items={session.items}
      hearts={null}
      fourColor={fourColorDeck}
      onAttempt={(log) => {
        if (soundOn) playSound(log.correct ? 'correct' : 'wrong')
        recordAnswer(log.concepts, log.correct)
      }}
      onQuit={() => navigate('/practice')}
      onComplete={(summary) => {
        const rewards = completeSession({ kind: 'practice', lessonIds: [], summary })
        if (soundOn) playSound('complete')
        setDone({ summary, rewards })
      }}
    />
  )
}
