import { GRID_RANKS, gridCell, type HandClass } from '../engine/ranges'

interface Props {
  selected: ReadonlySet<HandClass>
  /** When provided, cells are buttons that toggle. */
  onToggle?: (hc: HandClass) => void
  label?: string
}

/** The standard 13×13 starting-hand chart: pairs on the diagonal, suited above, offsuit below. */
export function RangeGrid({ selected, onToggle, label = 'Starting hand range' }: Props) {
  return (
    <div role="group" aria-label={label} className="grid select-none grid-cols-13 gap-px overflow-hidden rounded-xl border-2 border-line bg-line">
      {GRID_RANKS.map((_, row) =>
        GRID_RANKS.map((__, col) => {
          const hc = gridCell(row, col)
          const on = selected.has(hc)
          const kind = row === col ? 'pair' : row < col ? 'suited' : 'offsuit'
          const offColor = kind === 'pair' ? 'bg-gold-soft' : kind === 'suited' ? 'bg-surface' : 'bg-bg'
          const cls = [
            'flex aspect-square items-center justify-center text-[9px] font-extrabold leading-none tracking-tighter sm:text-[10px]',
            on ? 'bg-felt text-white' : `${offColor} text-muted`,
          ].join(' ')
          return onToggle ? (
            <button
              key={hc}
              type="button"
              aria-label={hc}
              aria-pressed={on}
              onClick={() => onToggle(hc)}
              className={cls}
            >
              {hc}
            </button>
          ) : (
            <div key={hc} aria-label={on ? `${hc} (in range)` : hc} className={cls}>
              {hc}
            </div>
          )
        }),
      )}
    </div>
  )
}
