import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Button } from '../components/Button'
import { formatDuration } from './format'
import type { LessonSummary } from './LessonPlayer'

export function StatTile({ label, value, tone }: { label: string; value: ReactNode; tone: 'gold' | 'felt' | 'sky' }) {
  const colors = { gold: 'border-gold bg-gold', felt: 'border-felt bg-felt', sky: 'border-sky bg-sky' }[tone]
  const text = { gold: 'text-gold-deep', felt: 'text-felt', sky: 'text-sky' }[tone]
  return (
    <div className={`flex-1 overflow-hidden rounded-2xl border-2 ${colors}`}>
      <p className="py-1 text-center text-xs font-black uppercase tracking-wider text-white">{label}</p>
      <p className={`rounded-xl bg-surface py-3 text-center text-xl font-black ${text}`}>{value}</p>
    </div>
  )
}

export function LessonComplete({
  title,
  summary,
  onContinue,
  hero,
  xp,
  extra,
  heading,
}: {
  title: string
  /** Overrides the "Lesson complete!" headline. */
  heading?: string
  summary: LessonSummary
  onContinue: () => void
  /** Mascot or illustration. */
  hero?: ReactNode
  xp?: number
  extra?: ReactNode
}) {
  const perfect = summary.mistakes === 0
  return (
    <div className="flex h-dvh flex-col">
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 text-center">
        {hero}
        <motion.h1 initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 text-3xl font-black text-gold-deep">
          {heading ?? (perfect ? 'Perfect lesson!' : 'Lesson complete!')}
        </motion.h1>
        <p className="mt-1 font-bold text-muted">{title}</p>
        <div className="mt-8 flex w-full max-w-md gap-3">
          {xp !== undefined && <StatTile label="Total XP" value={`+${xp}`} tone="gold" />}
          <StatTile label="Accuracy" value={`${Math.round(summary.accuracy * 100)}%`} tone="felt" />
          <StatTile label="Time" value={formatDuration(summary.durationMs)} tone="sky" />
        </div>
        {extra}
      </div>
      <div className="border-t-2 border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md">
          <Button block onClick={onContinue} autoFocus>
            Continue
          </Button>
        </div>
      </div>
    </div>
  )
}
