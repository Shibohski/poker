import { type ChangeEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bandit, type Mood } from '../components/Bandit'
import { Button } from '../components/Button'
import { ChoiceTile } from '../exercises/common'
import { parseBackup } from '../game/backup'
import { DAILY_GOALS } from '../game/progress'
import { useProgressStore } from '../store/progressStore'

const STEPS: { mood: Mood; title: string; body: string }[] = [
  {
    mood: 'happy',
    title: "Hi, I'm Bandit!",
    body: "I'll teach you No-Limit Texas Hold'em a few minutes a day. Play money only: we're here to get good, not to gamble.",
  },
  { mood: 'thinking', title: 'Pick a daily goal', body: 'You can change it any time in Settings.' },
  {
    mood: 'celebrate',
    title: "You're all set!",
    body: 'Unit 1 is a quick refresher on hand rankings. Already solid? Tap "Test out" on any unit to skip ahead.',
  },
]

export function OnboardingScreen() {
  const [step, setStep] = useState(0)
  const [goal, setGoal] = useState(20)
  const finish = useProgressStore((s) => s.finishOnboarding)
  const replace = useProgressStore((s) => s.replace)
  const fileRef = useRef<HTMLInputElement>(null)
  const [restoreError, setRestoreError] = useState<string | null>(null)

  // Returning player on a new device: restore an exported backup instead of starting over.
  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      replace({ ...parseBackup(await file.text()), onboarded: true })
      navigate('/', { replace: true })
    } catch (err) {
      setRestoreError(err instanceof SyntaxError ? "That file isn't valid JSON." : (err as Error).message)
    }
  }
  const navigate = useNavigate()
  const { mood, title, body } = STEPS[step]

  const next = () => {
    if (step < STEPS.length - 1) return setStep(step + 1)
    finish(goal)
    // Ask the browser not to evict saved progress (best effort, no prompt on most browsers).
    void navigator.storage?.persist?.().catch(() => {})
    navigate('/', { replace: true })
  }

  return (
    <div className="flex h-dvh flex-col">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center overflow-y-auto px-4 pt-[max(2.5rem,env(safe-area-inset-top))] text-center">
        <Bandit mood={mood} size={150} />
        <h1 className="mt-4 text-3xl font-black">{title}</h1>
        <p className="mt-2 text-lg text-muted">{body}</p>
        {step === 1 && (
          <div className="mt-6 w-full space-y-3" role="group" aria-label="Daily goal">
            {DAILY_GOALS.map((g) => (
              <ChoiceTile key={g.xp} state={goal === g.xp ? 'selected' : 'idle'} onClick={() => setGoal(g.xp)}>
                <span className="flex justify-between">
                  <span>{g.label}</span>
                  <span className="text-muted">{g.xp} XP / day</span>
                </span>
              </ChoiceTile>
            ))}
          </div>
        )}
      </div>
      <div className="border-t-2 border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md">
          <p className="mb-3 text-xs font-bold text-muted" aria-hidden>
            {step + 1} / {STEPS.length}
          </p>
          <Button block onClick={next}>
            {step === 0 ? "Let's go" : step === 1 ? 'Continue' : 'Start learning'}
          </Button>
          {step === 0 && (
            <>
              <button type="button" onClick={() => fileRef.current?.click()} className="mt-3 w-full py-1.5 text-sm font-extrabold uppercase tracking-wide text-felt">
                Restore from a backup
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={restore} data-testid="restore-file" />
              {restoreError && (
                <p role="alert" className="mt-2 text-center text-sm font-bold text-coral">
                  {restoreError}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
