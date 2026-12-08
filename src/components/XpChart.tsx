import { useState } from 'react'

export interface DayXp {
  key: string
  /** Short weekday label, e.g. "Mon". */
  label: string
  xp: number
}

const W = 320
const H = 150
const PAD = { top: 18, right: 36, bottom: 22, left: 30 }
const BAR = 22

/** Clean axis maximum: 10, 20, 25, 50, 100, … */
function niceMax(v: number): number {
  const steps = [10, 20, 25, 50, 100, 150, 200, 250, 500, 1000]
  return steps.find((s) => s >= v) ?? Math.ceil(v / 500) * 500
}

/**
 * Last-7-days XP: one series (felt green), the daily goal as a hairline reference,
 * today's value on its cap, a per-bar tooltip on hover/focus and a table for screen readers.
 */
export function XpChart({ days, goal }: { days: DayXp[]; goal: number }) {
  const [active, setActive] = useState<number | null>(null)
  // Headroom above the goal line so it never sits on the top gridline.
  const max = niceMax(Math.max(goal * 1.2, ...days.map((d) => d.xp)))
  const plotW = W - PAD.left - PAD.right
  const plotH = H - PAD.top - PAD.bottom
  const band = plotW / days.length
  const y = (v: number) => PAD.top + plotH - (v / max) * plotH
  const today = days.length - 1
  const tip = active === null ? null : days[active]

  return (
    <figure className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`XP over the last 7 days. Daily goal ${goal} XP.`}>
        {/* recessive axis: baseline + max tick */}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(0)} y2={y(0)} stroke="var(--line)" strokeWidth={1} />
        <line x1={PAD.left} x2={W - PAD.right} y1={y(max)} y2={y(max)} stroke="var(--line)" strokeWidth={1} />
        <text x={PAD.left - 6} y={y(0) + 4} textAnchor="end" className="fill-muted text-[10px] font-bold">0</text>
        <text x={PAD.left - 6} y={y(max) + 4} textAnchor="end" className="fill-muted text-[10px] font-bold">{max}</text>

        {days.map((d, i) => {
          const cx = PAD.left + band * i + band / 2
          const top = y(d.xp)
          const h = y(0) - top
          const r = Math.min(4, h)
          // 4px rounded data-end, square at the baseline.
          const path = h > 0 ? `M${cx - BAR / 2},${y(0)} V${top + r} Q${cx - BAR / 2},${top} ${cx - BAR / 2 + r},${top} H${cx + BAR / 2 - r} Q${cx + BAR / 2},${top} ${cx + BAR / 2},${top + r} V${y(0)} Z` : ''
          return (
            <g key={d.key}>
              {path && <path d={path} fill="var(--felt)" opacity={active === null || active === i ? 1 : 0.55} />}
              <text x={cx} y={H - 6} textAnchor="middle" className={`text-[10px] font-extrabold ${i === today ? 'fill-ink' : 'fill-muted'}`}>
                {i === today ? 'Today' : d.label}
              </text>
              {i === today && d.xp > 0 && (() => {
                // Value on the cap; if that would collide with the goal line, set it inside the bar (white on felt).
                const clash = Math.abs(top - 5 - y(goal)) < 10
                const inside = clash && h >= 18
                return (
                  <text x={cx} y={inside ? top + 13 : clash ? top - 14 : top - 5} textAnchor="middle" className={`text-[11px] font-black ${inside ? 'fill-white' : 'fill-ink'}`}>
                    {d.xp}
                  </text>
                )
              })()}
              {/* hit target: the whole column, larger than the mark */}
              <rect
                x={cx - band / 2}
                y={PAD.top}
                width={band}
                height={plotH}
                fill="transparent"
                tabIndex={0}
                aria-label={`${d.label}: ${d.xp} XP`}
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className="outline-none"
              />
            </g>
          )
        })}

        {/* daily goal reference: hairline drawn over the bars, labelled in text ink */}
        <line x1={PAD.left} x2={W - PAD.right} y1={y(goal)} y2={y(goal)} stroke="var(--ink)" strokeOpacity={0.45} strokeWidth={1} pointerEvents="none" />
        <text x={W - PAD.right + 4} y={y(goal) + 4} className="fill-muted text-[10px] font-extrabold">
          Goal
        </text>
      </svg>
      {tip && active !== null && (
        <div
          role="status"
          className="pointer-events-none absolute -translate-x-1/2 rounded-xl border-2 border-line bg-surface px-2.5 py-1 text-xs shadow"
          style={{ left: `${((PAD.left + band * active + band / 2) / W) * 100}%`, top: 0 }}
        >
          <strong className="text-sm font-black">{tip.xp} XP</strong> <span className="text-muted">{tip.label}</span>
        </div>
      )}
      <table className="sr-only">
        <caption>XP per day, last 7 days</caption>
        <thead>
          <tr>
            <th>Day</th>
            <th>XP</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.key}>
              <td>{d.key}</td>
              <td>{d.xp}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
