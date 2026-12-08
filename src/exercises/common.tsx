import type { ReactNode } from 'react'
import type { Card } from '../engine/cards'
import { PlayingCard, type PlayingCardProps } from '../components/PlayingCard'
import type { Answer, Grade } from '../lesson/grade'
import type { TileState } from './helpers'

export interface ExerciseViewProps<E> {
  exercise: E
  answer: Answer | null
  onAnswer: (answer: Answer | null) => void
  /** Set once the answer has been checked: views show right/wrong and stop accepting input. */
  reveal: Grade | null
  fourColor?: boolean
}

const tileStyles: Record<TileState, string> = {
  idle: 'border-line bg-surface hover:bg-bg',
  selected: 'border-sky bg-sky-soft',
  correct: 'border-felt bg-felt-soft',
  wrong: 'border-coral bg-coral-soft',
  disabled: 'border-line bg-surface opacity-60',
}

/** A chunky answer tile (Duolingo-style): 2px border with a thicker bottom edge. */
export function ChoiceTile({
  state,
  onClick,
  children,
  label,
  testId,
  className = '',
  center = false,
}: {
  state: TileState
  onClick?: () => void
  children: ReactNode
  label?: string
  testId?: string
  className?: string
  center?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!onClick}
      aria-pressed={state === 'selected'}
      aria-label={label}
      data-testid={testId}
      data-state={state}
      className={[
        'w-full rounded-2xl border-2 border-b-4 px-4 py-3 font-bold transition-colors active:translate-y-px',
        'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky disabled:cursor-default',
        center ? 'text-center' : 'text-left',
        tileStyles[state],
        className,
      ].join(' ')}
    >
      {children}
    </button>
  )
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-muted">{children}</p>
}

export function CardRow({
  cards,
  size = 'md',
  fourColor,
  toneOf,
}: {
  cards: readonly Card[]
  size?: PlayingCardProps['size']
  fourColor?: boolean
  toneOf?: (c: Card) => PlayingCardProps['tone']
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {cards.map((c) => (
        <PlayingCard key={c} card={c} size={size} fourColor={fourColor} tone={toneOf?.(c)} />
      ))}
    </div>
  )
}

export function Prompt({ children }: { children: ReactNode }) {
  return <h2 className="text-2xl font-black leading-tight">{children}</h2>
}

