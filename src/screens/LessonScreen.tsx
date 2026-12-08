import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { curriculum } from '../content/curriculum'
import { findLesson } from '../content/lessons'
import { buildItems } from '../lesson/build'
import { LessonComplete } from '../lesson/LessonComplete'
import { LessonPlayer, type LessonSummary } from '../lesson/LessonPlayer'
import { OutOfHearts, RewardList, TestOutFailed } from '../lesson/SessionScreens'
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

/** A test-out allows this many mistakes before it ends. */
const TEST_OUT_LIVES = 3

/** Every lesson in this unit and the units before it. */
function lessonsThrough(unitId: string): string[] {
  const end = curriculum.findIndex((u) => u.id === unitId)
  return curriculum.slice(0, end + 1).flatMap((u) => u.lessons.map((l) => l.id))
}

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
  // ?testout=1 on a checkpoint: pass it to skip the whole unit (and everything before it).
  const testOut = params.get('testout') === '1' && ref?.lesson.kind === 'checkpoint'
  const [mistakes, setMistakes] = useState(0)

  const progress = useProgress()
  const loseHeart = useProgressStore((s) => s.loseHeart)
  const recordAnswer = useProgressStore((s) => s.recordAnswer)
  const completeSession = useProgressStore((s) => s.completeSession)
  const updateSettings = useProgressStore((s) => s.updateSettings)
  const { heartsEnabled, soundOn, fourColorDeck } = progress.settings
  const hearts = testOut ? TEST_OUT_LIVES - mistakes : heartsEnabled ? progress.hearts.count : null
  // Decided once on entry: a lesson can't be started with zero hearts (test-outs have their own lives).
  const [blocked, setBlocked] = useState(() => !testOut && hearts === 0)
  const goUnlimited = () => {
    updateSettings({ heartsEnabled: false })
    setBlocked(false)
    setOutOfHearts(false)
  }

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

  if (outOfHearts && testOut) return <TestOutFailed unitTitle={ref.unit.title} />
  if (blocked) return <OutOfHearts hearts={progress.hearts} onUnlimited={goUnlimited} />

  if (done) {
    return (
      <>
        <Confetti />
        <LessonComplete
          title={testOut ? `Unit ${ref.unit.number} tested out: ${ref.unit.title}` : ref.lesson.title}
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
    recordAnswer(log.concepts, log.correct)
    if (log.correct) return
    if (testOut) setMistakes((m) => m + 1)
    else loseHeart()
  }

  const onComplete = (summary: LessonSummary) => {
    const rewards = testOut
      ? completeSession({ kind: 'testout', lessonIds: lessonsThrough(ref.unit.id), summary })
      : completeSession({ kind: ref.lesson.kind === 'checkpoint' ? 'checkpoint' : 'lesson', lessonIds: [ref.lesson.id], summary })
    if (soundOn) playSound('complete')
    setDone({ summary, rewards })
  }

  return (
    <>
      <LessonPlayer
        items={items}
        hearts={hearts}
        fourColor={fourColorDeck}
        onAttempt={onAttempt}
        onOutOfHearts={() => setOutOfHearts(true)}
        onQuit={() => navigate('/')}
        onComplete={onComplete}
      />
      {/* Out of hearts mid-lesson: the lesson stays underneath, so unlimited hearts can pick it up again. */}
      {outOfHearts && <OutOfHearts hearts={progress.hearts} onUnlimited={goUnlimited} />}
    </>
  )
}
