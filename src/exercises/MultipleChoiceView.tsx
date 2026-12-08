import type { MultipleChoice } from '../content/schema'
import { PlayingCard } from '../components/PlayingCard'
import { PokerTable } from '../components/PokerTable'
import { POSITIONS } from '../engine/positions'
import { CardRow, ChoiceTile, type ExerciseViewProps, Prompt, SectionLabel } from './common'
import { cardsLabel, tileState } from './helpers'

export function MultipleChoiceView({ exercise: e, answer, onAnswer, reveal, fourColor }: ExerciseViewProps<MultipleChoice>) {
  const cardOptions = e.options.every((o) => o.cards)
  return (
    <div className="space-y-5">
      <Prompt>{e.prompt}</Prompt>
      {e.table && (
        <PokerTable
          hero={e.table.hero}
          highlight={e.table.highlight}
          folded={e.table.active ? POSITIONS.filter((p) => !e.table!.active!.includes(p)) : []}
          bets={e.table.bets}
          center={e.table.center}
        />
      )}
      {(e.cards || e.board) && (
        <div className="space-y-3">
          {(e.cards || e.villain) && (
            <div className="flex gap-6">
              {e.cards && (
                <div>
                  {(e.board || e.villain) && <SectionLabel>Your hand</SectionLabel>}
                  <CardRow cards={e.cards} fourColor={fourColor} size={e.board ? 'md' : e.cards.length > 5 ? 'sm' : 'md'} />
                </div>
              )}
              {e.villain && (
                <div>
                  <SectionLabel>Opponent</SectionLabel>
                  <CardRow cards={e.villain} fourColor={fourColor} />
                </div>
              )}
            </div>
          )}
          {e.board && (
            <div>
              <SectionLabel>Board</SectionLabel>
              <CardRow cards={e.board} fourColor={fourColor} />
            </div>
          )}
        </div>
      )}
      <div className={cardOptions ? 'grid grid-cols-2 gap-3' : 'space-y-3'} role="group" aria-label="Answers">
        {e.options.map((o, i) => (
          <ChoiceTile
            key={i}
            testId={`choice-${i}`}
            state={tileState(i, answer, reveal, e.answer)}
            onClick={reveal ? undefined : () => onAnswer(i)}
            label={o.cards ? cardsLabel(o.cards) : undefined}
          >
            {o.cards ? (
              <span className="flex justify-center gap-1">
                {o.cards.map((c) => (
                  <PlayingCard key={c} card={c} size="sm" fourColor={fourColor} decorative />
                ))}
              </span>
            ) : (
              o.text
            )}
          </ChoiceTile>
        ))}
      </div>
    </div>
  )
}
