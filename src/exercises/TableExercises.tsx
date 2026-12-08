import { PokerTable, type SeatState } from '../components/PokerTable'
import { RangeGrid } from '../components/RangeGrid'
import type { ActionDecision, PickSeat, RangeCells } from '../content/schema'
import { CHART_NOTE, RFI } from '../content/ranges/6max-100bb'
import { POSITION_NAMES, POSITIONS, type Position } from '../engine/positions'
import { actionInfo } from '../lesson/actions'
import { rangeCellsAnswer, solve } from '../lesson/grade'
import { CardRow, ChoiceTile, type ExerciseViewProps, Prompt, SectionLabel } from './common'
import { tileState } from './helpers'

const ACTION_TONE = ['text-coral', 'text-sky', 'text-felt']

export function ActionDecisionView({ exercise: e, answer, onAnswer, reveal, fourColor }: ExerciseViewProps<ActionDecision>) {
  const info = actionInfo(e)
  const right = solve(e) as number
  return (
    <div className="space-y-4">
      <Prompt>{info.prompt}</Prompt>
      <PokerTable hero={e.hero} folded={info.folded} bets={info.bets} center={`Pot ${info.pot}bb`} />
      <div className="flex items-center justify-center gap-3">
        <CardRow cards={e.hand} size="lg" fourColor={fourColor} />
        <span className="rounded-xl bg-felt-soft px-3 py-1 font-black text-felt" aria-label={`Your hand: ${info.hc}`}>
          {info.hc}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Actions">
        {info.options.map((text, i) => (
          <ChoiceTile
            key={text}
            state={tileState(i, answer, reveal, right)}
            onClick={reveal ? undefined : () => onAnswer(i)}
            testId={`choice-${i}`}
            center
            className={`text-lg uppercase ${tileState(i, answer, reveal, right) === 'idle' ? ACTION_TONE[i] : ''}`}
          >
            {text}
          </ChoiceTile>
        ))}
      </div>
    </div>
  )
}

export function PickSeatView({ exercise: e, answer, onAnswer, reveal }: ExerciseViewProps<PickSeat>) {
  const right = POSITIONS.indexOf(e.answer)
  const folded = e.active ? POSITIONS.filter((p) => !e.active!.includes(p)) : []
  const seatState = (p: Position): SeatState => {
    const i = POSITIONS.indexOf(p)
    const t = tileState(i, answer, reveal, right)
    if (t === 'disabled') return 'dim'
    if (t === 'idle' && folded.includes(p)) return 'dim'
    return t
  }
  return (
    <div className="space-y-5">
      <Prompt>{e.prompt}</Prompt>
      <PokerTable
        hero={e.hero}
        folded={folded}
        hideLabels={e.hideLabels && !reveal}
        highlight={e.highlight}
        onSeat={reveal ? undefined : (p) => onAnswer(POSITIONS.indexOf(p))}
        seatState={seatState}
      />
      <p className="text-center text-sm font-bold text-muted">Tap a seat. The white D chip is the dealer button.</p>
    </div>
  )
}

export function RangeCellsView({ exercise: e, answer, onAnswer, reveal }: ExerciseViewProps<RangeCells>) {
  const picked = (Array.isArray(answer) ? answer : []) as string[]
  const right = rangeCellsAnswer(e)
  const toggle = (hc: string) => onAnswer(picked.includes(hc) ? picked.filter((x) => x !== hc) : [...picked, hc])
  return (
    <div className="space-y-4">
      <Prompt>{e.prompt}</Prompt>
      <SectionLabel>Tap every hand the {POSITION_NAMES[e.position]} opens</SectionLabel>
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Candidate hands">
        {e.candidates.map((hc) => {
          const on = picked.includes(hc)
          const state = reveal ? (right.includes(hc) ? 'correct' : on ? 'wrong' : 'disabled') : on ? 'selected' : 'idle'
          return (
            <ChoiceTile key={hc} state={state} onClick={reveal ? undefined : () => toggle(hc)} label={hc} center className="text-xl font-black">
              {hc}
            </ChoiceTile>
          )
        })}
      </div>
      {reveal && (
        <div>
          <SectionLabel>{POSITION_NAMES[e.position]} opening range</SectionLabel>
          <RangeGrid selected={RFI[e.position]} label={`${e.position} opening range`} />
          <p className="mt-1 text-xs text-muted">{CHART_NOTE}</p>
        </div>
      )}
    </div>
  )
}
