import type { CSSProperties } from 'react'

const COLORS = ['#0F7A4F', '#F5B82E', '#E5484D', '#2F80ED', '#12A594', '#FFC800']

/** A one-shot burst of confetti. Positions come from the index, so renders are stable. */
export function Confetti({ pieces = 36 }: { pieces?: number }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden" aria-hidden>
      {Array.from({ length: pieces }, (_, i) => {
        const r = (n: number) => ((i * 9301 + n * 49297) % 233280) / 233280 // deterministic pseudo-random
        const style = {
          left: `${r(1) * 100}%`,
          background: COLORS[i % COLORS.length],
          '--drift': `${(r(2) - 0.5) * 160}px`,
          '--spin': `${(r(3) - 0.5) * 1080}deg`,
          '--dur': `${1.8 + r(4) * 1.4}s`,
          '--delay': `${r(5) * 0.5}s`,
        } as CSSProperties
        return <span key={i} className="confetti-piece" style={style} />
      })}
    </div>
  )
}
