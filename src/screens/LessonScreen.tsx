import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { findLesson } from '../content/lessons'
import { buildItems } from '../lesson/build'
import { LessonComplete } from '../lesson/LessonComplete'
import { LessonPlayer, type LessonSummary } from '../lesson/LessonPlayer'
import { OutOfHearts, RewardList } from '../lesson/SessionScreens'
import type { AttemptLog } from '../lesson/session'
import { Bandit } from '../components/Bandit'
import { ComingSoon } from '../components/ComingSoon'
import { Confetti } from '../components/Confetti'
import { SpadeIcon } from '../components/icons'
import { buttonClass } from '../components/buttonClass'
import { playSound } from '../game/sound'
import type { Rewards } from '../game/progress'
import { useProgress, useProgressStore } from '../store/progressStore'
import { NotFoundScreen } from './placeholders'

const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

export function LessonScreen() {
  const { lessonId = '' } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const ref = findLesson(lessonId)
  // ?seed=123 makes a lesson reproducible (used by end-to-end tests).
  const [seed] = useState(() => Number(params.get('seed')) || randomSeed())
  const sources = ref?.sources
  const items = useMemo(() => (sources ? buildItems(sources, seed) : []), [sources, seed])
  const [done, setDone] = useState<{ summary: LessonSummary; rewards: Rewards } | null>(null)
  const [outOfHearts, setOutOfHearts] = useState(false)

  const progress = useProgress()
  const loseHeart = useProgressStore((s) => s.loseHeart)
  const completeSession = useProgressStore((s) => s.completeSession)
  const { heartsEnabled, soundOn, fourColorDeck } = progress.settings
  const hearts = heartsEnabled ? progress.hearts.count : null
  // Decided once on entry: a lesson can't be started with zero hearts.
  const [blocked] = useState(() => hearts === 0)

  if (!ref) return <NotFoundScreen />

  if (!ref.sources) {
    return (
      <div className="mx-auto flex min-h-full max-w-md flex-col px-4 py-4">
        <div className="flex-1">
          <ComingSoon icon={<SpadeIcon size={40} />} title={ref.lesson.title} phase="Phase 4" items={['Lesson content for this unit is on its way.']} />
        </div>
        <Link to="/" className={buttonClass('primary', true)}>
          Back to path
        </Link>
      </div>
    )
  }

  if (blocked || outOfHearts) return <OutOfHearts hearts={progress.hearts} />

  if (done) {
    return (
      <>
        <Confetti />
        <LessonComplete
          title={ref.lesson.title}
          summary={done.summary}
          xp={done.rewards.xp.total}
          hero={<Bandit mood="celebrate" size={140} />}
          extra={<RewardList rewards={done.rewards} freezes={progress.streak.freezes} />}
          onContinue={() => navigate('/')}
        />
      </>
    )
  }

  const onAttempt = (log: AttemptLog) => {
    if (soundOn) playSound(log.correct ? 'correct' : 'wrong')
    if (!log.correct) loseHeart()
  }

  const onComplete = (summary: LessonSummary) => {
    const rewards = completeSession({ kind: ref.lesson.kind === 'checkpoint' ? 'checkpoint' : 'lesson', lessonIds: [ref.lesson.id], summary })
    if (soundOn) playSound('complete')
    setDone({ summary, rewards })
  }

  return (
    <LessonPlayer
      items={items}
      hearts={hearts}
      fourColor={fourColorDeck}
      onAttempt={onAttempt}
      onOutOfHearts={() => setOutOfHearts(true)}
      onQuit={() => navigate('/')}
      onComplete={onComplete}
    />
  )
}
