import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { isExercise, type LessonItem, type TipItem } from '../content/schema'
import { Bandit } from '../components/Bandit'
import { Button } from '../components/Button'
import { CheckIcon, HeartIcon } from '../components/icons'
import { CardRow } from '../exercises/common'
import { ExerciseView } from '../exercises/ExerciseView'
import { type Answer, grade, type Grade, initialAnswer, isAnswerComplete } from './grade'
import { accuracy, advance, type AttemptLog, currentItem, exerciseCount, progress, type SessionState, startSession, submit } from './session'

export interface LessonSummary {
  accuracy: number
  mistakes: number
  exercises: number
  durationMs: number
  log: AttemptLog[]
}

interface Props {
  items: LessonItem[]
  onQuit: () => void
  onComplete: (summary: LessonSummary) => void
  /** Remaining hearts, or null when hearts are switched off. */
  hearts?: number | null
  /** Called after each checked answer (the parent updates hearts, memory, …). */
  onAttempt?: (log: AttemptLog) => void
  /** Called when a wrong answer leaves the player with no hearts. */
  onOutOfHearts?: () => void
  fourColor?: boolean
}

const PRAISE = ['Nice!', 'Great read!', 'Correct!', 'Well played!', 'Spot on!']

function ProgressBar({ value }: { value: number }) {
  return (
    <div
      className="h-4 flex-1 overflow-hidden rounded-full bg-line"
      role="progressbar"
      aria-label="Lesson progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
    >
      <motion.div
        className="h-full rounded-full bg-felt"
        initial={false}
        animate={{ width: `${Math.max(value * 100, 2)}%` }}
        transition={{ type: 'spring', stiffness: 160, damping: 22 }}
      >
        <div className="mx-2 mt-1 h-1 rounded-full bg-white/30" />
      </motion.div>
    </div>
  )
}

function TipView({ tip }: { tip: TipItem }) {
  return (
    <div className="space-y-4">
      <div className="flex items-end gap-3">
        <Bandit mood="thinking" size={72} />
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-gold-deep">Tip</p>
          <h2 className="text-2xl font-black leading-tight">{tip.title}</h2>
        </div>
      </div>
      <p className="text-lg leading-relaxed">{tip.body}</p>
      {tip.cards && <CardRow cards={tip.cards} />}
    </div>
  )
}

function FeedbackSheet({ result, explanation, praise, onContinue }: { result: Grade; explanation?: string; praise: string; onContinue: () => void }) {
  const ok = result.correct
  return (
    <motion.div
      initial={{ y: 40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className={`border-t-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${ok ? 'border-felt/30 bg-felt-soft' : 'border-coral/30 bg-coral-soft'}`}
      role="status"
      aria-live="assertive"
      data-testid="feedback"
      data-correct={ok}
    >
      <div className="mx-auto max-w-md">
        <p className={`flex items-center gap-2 text-2xl font-black ${ok ? 'text-felt' : 'text-coral'}`}>
          <span className={`grid size-8 place-items-center rounded-full text-white ${ok ? 'bg-felt' : 'bg-coral'}`}>
            {ok ? <CheckIcon size={20} /> : <span className="text-xl leading-none">×</span>}
          </span>
          {ok ? praise : 'Not quite'}
        </p>
        {!ok && (
          <p className="mt-2 font-extrabold text-coral">
            Correct answer: <span className="text-ink">{result.solution}</span>
          </p>
        )}
        {explanation && <p className="mt-1.5 text-sm font-semibold leading-snug text-ink/80">{explanation}</p>}
        <Button variant={ok ? 'primary' : 'danger'} block className="mt-4" onClick={onContinue} autoFocus>
          Continue
        </Button>
      </div>
    </motion.div>
  )
}

/** One item on screen. Keyed by session turn, so the local answer resets for every item. */
function ItemStage({
  session,
  onCheck,
  onAdvance,
  fourColor,
}: {
  session: SessionState
  onCheck: (answer: Answer) => void
  onAdvance: () => void
  fourColor?: boolean
}) {
  const item = currentItem(session)!
  const [answer, setAnswer] = useState<Answer | null>(() => (isExercise(item) ? initialAnswer(item) : null))
  const reveal = session.status === 'feedback' ? session.lastGrade : null
  const ready = isExercise(item) ? isAnswerComplete(item, answer) : true

  const primary = useCallback(() => {
    if (!isExercise(item) || reveal) onAdvance()
    else if (ready && answer !== null) onCheck(answer)
  }, [item, reveal, ready, answer, onAdvance, onCheck])

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Enter' && !(ev.target instanceof HTMLButtonElement)) primary()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [primary])

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        <motion.div
          className="mx-auto max-w-md px-4 py-6"
          initial={{ x: 24, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          {isExercise(item) ? (
            <ExerciseView exercise={item} answer={answer} onAnswer={setAnswer} reveal={reveal} fourColor={fourColor} />
          ) : (
            <TipView tip={item} />
          )}
        </motion.div>
      </div>
      {reveal ? (
        <FeedbackSheet
          result={reveal}
          explanation={isExercise(item) ? item.explanation : undefined}
          praise={PRAISE[session.turn % PRAISE.length]}
          onContinue={onAdvance}
        />
      ) : (
        <div className="border-t-2 border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto max-w-md">
            <Button block disabled={!ready} onClick={primary}>
              {isExercise(item) ? 'Check' : 'Continue'}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}

function QuitSheet({ onStay, onQuit }: { onStay: () => void; onQuit: () => void }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/40" role="dialog" aria-modal="true" aria-labelledby="quit-title">
      <motion.div initial={{ y: 80 }} animate={{ y: 0 }} transition={{ duration: 0.18, ease: 'easeOut' }} className="w-full rounded-t-3xl bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md text-center">
          <h2 id="quit-title" className="text-xl font-black">
            Leave the table?
          </h2>
          <p className="mt-1 text-muted">You&apos;ll lose your progress in this lesson.</p>
          <Button block className="mt-5" onClick={onStay} autoFocus>
            Keep learning
          </Button>
          <button type="button" onClick={onQuit} className="mt-3 w-full py-2 font-extrabold uppercase tracking-wide text-coral">
            Quit lesson
          </button>
        </div>
      </motion.div>
    </div>
  )
}

export function LessonPlayer({ items, onQuit, onComplete, hearts = null, onAttempt, onOutOfHearts, fourColor }: Props) {
  const [session, setSession] = useState(() => startSession(items))
  const [startedAt] = useState(() => Date.now())
  const [confirmQuit, setConfirmQuit] = useState(false)

  const check = (answer: Answer) => {
    const item = currentItem(session)
    if (!item || !isExercise(item)) return
    const next = submit(session, grade(item, answer))
    setSession(next)
    onAttempt?.(next.log[next.log.length - 1])
  }

  const next = () => {
    if (session.lastGrade && !session.lastGrade.correct && hearts !== null && hearts <= 0) {
      onOutOfHearts?.()
      return
    }
    const after = advance(session)
    setSession(after)
    if (after.status === 'done') {
      onComplete({
        accuracy: accuracy(after),
        mistakes: after.mistakes,
        exercises: exerciseCount(after),
        durationMs: Date.now() - startedAt,
        log: after.log,
      })
    }
  }

  if (session.status === 'done') return null

  return (
    <div className="flex h-dvh flex-col">
      <header className="shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex max-w-md items-center gap-3 px-4 pt-4">
          <button type="button" aria-label="Quit lesson" onClick={() => setConfirmQuit(true)} className="-ml-1 px-1 text-3xl font-black leading-none text-muted">
            ×
          </button>
          <ProgressBar value={progress(session)} />
          {hearts !== null && (
            <span className="flex items-center gap-1 font-black text-coral" aria-label={`${hearts} hearts left`}>
              <HeartIcon size={24} /> {hearts}
            </span>
          )}
        </div>
      </header>
      <ItemStage key={session.turn} session={session} onCheck={check} onAdvance={next} fourColor={fourColor} />
      {confirmQuit && <QuitSheet onStay={() => setConfirmQuit(false)} onQuit={onQuit} />}
    </div>
  )
}
