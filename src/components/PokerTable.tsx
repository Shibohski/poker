import { POSITION_NAMES, type Position, seatFromButton } from '../engine/positions'

export type SeatState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dim'

interface Props {
  /** Seat drawn at the bottom and marked "You". Without a hero the button sits at the bottom. */
  hero?: Position
  /** Seats that already folded (drawn faded). */
  folded?: readonly Position[]
  /** Chips in front of a seat, e.g. { SB: '0.5', BB: '1', UTG: '2.5' } (big blinds). */
  bets?: Partial<Record<Position, string>>
  /** Text in the middle of the felt, e.g. "Pot 4bb". */
  center?: string
  /** When given, seats are buttons (pick-a-seat exercises). */
  onSeat?: (p: Position) => void
  seatState?: (p: Position) => SeatState
  /** Hide the seat labels (for "name this seat" questions). */
  hideLabels?: boolean
  highlight?: Position
}

const SEATS_CLOCKWISE: Position[] = ['BTN', 'SB', 'BB', 'UTG', 'HJ', 'CO']

/** Seat centre as % of the table box. Seat k steps clockwise from the bottom. */
function seatXY(k: number): [number, number] {
  const theta = ((90 + k * 60) * Math.PI) / 180
  return [50 + 41 * Math.cos(theta), 50 + 39 * Math.sin(theta)]
}

const seatStyles: Record<SeatState, string> = {
  idle: 'bg-surface border-line text-ink',
  selected: 'bg-sky-soft border-sky text-ink',
  correct: 'bg-felt-soft border-felt text-felt',
  wrong: 'bg-coral-soft border-coral text-coral',
  dim: 'bg-bg border-line text-muted/70',
}

/** A 6-max table seen from above: action moves clockwise, the dealer button marks the BTN. */
export function PokerTable({ hero, folded = [], bets = {}, center, onSeat, seatState, hideLabels, highlight }: Props) {
  const anchor = seatFromButton(hero ?? 'BTN')
  return (
    <div className="relative mx-auto aspect-[10/7] w-full max-w-sm select-none" data-testid="poker-table">
      {/* felt */}
      <div className="absolute inset-[11%] rounded-[50%] border-[6px] border-gold-deep/70 bg-felt shadow-inner">
        <div className="absolute inset-2 rounded-[50%] border-2 border-white/10" />
        {center && (
          <p className="absolute inset-0 flex items-center justify-center text-sm font-black uppercase tracking-wider text-white/85">{center}</p>
        )}
      </div>

      {SEATS_CLOCKWISE.map((p, i) => {
        const k = (i - anchor + 6) % 6
        const [x, y] = seatXY(k)
        const isHero = p === hero
        const isFolded = folded.includes(p)
        const state: SeatState = seatState?.(p) ?? (isFolded ? 'dim' : p === highlight ? 'selected' : 'idle')
        const bet = bets[p]
        const [bx, by] = [50 + (x - 50) * 0.52, 50 + (y - 50) * 0.5]
        const label = hideLabels ? '?' : p
        const seatClass = [
          'absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-b-4 text-sm font-black',
          seatStyles[state],
          isHero ? 'ring-4 ring-gold' : '',
          onSeat ? 'active:translate-y-[-48%] focus-visible:outline-3 focus-visible:outline-sky' : '',
        ].join(' ')
        const content = (
          <>
            <span className="flex flex-col items-center leading-none">
              {label}
              {isFolded && !onSeat && <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wide">folded</span>}
            </span>
            {isHero && <span className="absolute -bottom-5 rounded-full bg-gold px-1.5 text-[10px] font-black uppercase text-ink">You</span>}
          </>
        )
        return (
          <div key={p}>
            {onSeat ? (
              <button
                type="button"
                className={seatClass}
                style={{ left: `${x}%`, top: `${y}%` }}
                onClick={() => onSeat(p)}
                aria-label={hideLabels ? `Seat ${k + 1}` : `${POSITION_NAMES[p]} (${p})`}
                aria-pressed={state === 'selected'}
                data-seat={p}
                data-state={state}
              >
                {content}
              </button>
            ) : (
              <div
                className={seatClass}
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-label={`${POSITION_NAMES[p]}${isHero ? ' (you)' : ''}${isFolded ? ', folded' : ''}${bet ? `, ${bet} big blinds in` : ''}`}
                data-seat={p}
              >
                {content}
              </div>
            )}
            {p === 'BTN' && (
              <span
                className="absolute grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-ink/20 bg-white text-[11px] font-black text-ink shadow"
                style={{ left: `${50 + (x - 50) * 0.7 + 7}%`, top: `${50 + (y - 50) * 0.7}%` }}
                aria-label="Dealer button"
              >
                D
              </span>
            )}
            {bet && (
              <span
                className="absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full bg-ink/70 py-0.5 pr-2 pl-0.5 text-[11px] font-black text-white"
                style={{ left: `${bx}%`, top: `${by}%` }}
                aria-hidden
              >
                <span className="size-3.5 rounded-full border-2 border-dashed border-white bg-gold" />
                {bet}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
