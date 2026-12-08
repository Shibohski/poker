import type { Card } from '../engine/cards'
import { evaluate } from '../engine/evaluator'
import type { BuildHand, HandVsHand, PickBestHand } from '../content/schema'
import { PlayingCard } from '../components/PlayingCard'
import { cardName } from '../engine/cards'
import { HAND_LETTERS, HVH_OUTCOMES, handVsHandOutcome, pickBestHandWinner, solve } from '../lesson/grade'
import { CardRow, ChoiceTile, type ExerciseViewProps, Prompt, SectionLabel } from './common'
import { cardsLabel, tileState } from './helpers'

export function PickBestHandView({ exercise: e, answer, onAnswer, reveal, fourColor }: ExerciseViewProps<PickBestHand>) {
  const winner = reveal ? pickBestHandWinner(e) : -1
  return (
    <div className="space-y-5">
      <Prompt>{e.prompt}</Prompt>
      <div>
        <SectionLabel>Board</SectionLabel>
        <CardRow cards={e.board} fourColor={fourColor} />
      </div>
      <div className="space-y-3" role="group" aria-label="Hands">
        {e.hands.map((hand, i) => (
          <ChoiceTile
            key={i}
            testId={`choice-${i}`}
            state={tileState(i, answer, reveal, winner)}
            onClick={reveal ? undefined : () => onAnswer(i)}
            label={`Hand ${HAND_LETTERS[i]}: ${cardsLabel(hand)}`}
          >
            <span className="flex items-center gap-3">
              <span className="w-[4.5rem] shrink-0 whitespace-nowrap text-sm font-black uppercase text-muted">Hand {HAND_LETTERS[i]}</span>
              <span className="flex gap-1">
                {hand.map((c) => (
                  <PlayingCard key={c} card={c} size="sm" fourColor={fourColor} decorative />
                ))}
              </span>
              {reveal && <span className="ml-auto text-right text-sm font-extrabold">{evaluate([...hand, ...e.board]).label}</span>}
            </span>
          </ChoiceTile>
        ))}
      </div>
    </div>
  )
}

export function HandVsHandView({ exercise: e, answer, onAnswer, reveal, fourColor }: ExerciseViewProps<HandVsHand>) {
  const outcome = reveal ? handVsHandOutcome(e) : -1
  return (
    <div className="space-y-5">
      <Prompt>{e.prompt}</Prompt>
      <div>
        <SectionLabel>Board</SectionLabel>
        <CardRow cards={e.board} fourColor={fourColor} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {e.hands.map((hand, i) => (
          <div key={i} className="rounded-2xl border-2 border-line bg-surface p-3">
            <SectionLabel>Player {HAND_LETTERS[i]}</SectionLabel>
            <CardRow cards={hand} fourColor={fourColor} />
            {reveal && <p className="mt-2 text-sm font-extrabold leading-tight">{evaluate([...hand, ...e.board]).label}</p>}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Answers">
        {HVH_OUTCOMES.map((text, i) => (
          <ChoiceTile
            key={text}
            testId={`choice-${i}`}
            state={tileState(i, answer, reveal, outcome)}
            onClick={reveal ? undefined : () => onAnswer(i)}
            center
            className="px-2 text-sm"
          >
            {text}
          </ChoiceTile>
        ))}
      </div>
    </div>
  )
}

export function BuildHandView({ exercise: e, answer, onAnswer, reveal, fourColor }: ExerciseViewProps<BuildHand>) {
  const selected = (Array.isArray(answer) ? answer : []) as Card[]
  const best = reveal && !reveal.correct ? (solve(e) as Card[]) : null

  const toggle = (c: Card) => {
    if (reveal) return
    const next = selected.includes(c) ? selected.filter((x) => x !== c) : selected.length < 5 ? [...selected, c] : selected
    onAnswer(next.length ? next : null)
  }

  const toneOf = (c: Card) => {
    if (best) return best.includes(c) ? 'highlight' : 'dim'
    if (reveal) return selected.includes(c) ? 'highlight' : 'dim'
    return selected.includes(c) ? 'selected' : 'normal'
  }

  const cardButton = (c: Card) => (
    <button
      key={c}
      type="button"
      onClick={() => toggle(c)}
      disabled={Boolean(reveal)}
      aria-pressed={selected.includes(c)}
      aria-label={cardName(c)}
      className="rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky"
    >
      <PlayingCard card={c} fourColor={fourColor} tone={toneOf(c)} decorative />
    </button>
  )

  return (
    <div className="space-y-5">
      <Prompt>{e.prompt}</Prompt>
      <div>
        <SectionLabel>Your hand</SectionLabel>
        <div className="flex gap-1.5">{e.hole.map(cardButton)}</div>
      </div>
      <div>
        <SectionLabel>Board</SectionLabel>
        <div className="flex flex-wrap gap-1.5">{e.board.map(cardButton)}</div>
      </div>
      <p className="text-sm font-extrabold text-muted" aria-live="polite">
        {best ? 'Gold rings show a best five.' : `${selected.length} / 5 selected`}
      </p>
    </div>
  )
}
