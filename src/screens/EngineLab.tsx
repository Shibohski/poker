import { type ReactNode, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PlayingCard } from '../components/PlayingCard'
import { RangeGrid } from '../components/RangeGrid'
import { Bandit, type Mood } from '../components/Bandit'
import {
  type Card,
  calculateEquity,
  type EquityReport,
  evaluate,
  formatRange,
  type HandResult,
  parseCards,
  parseRange,
  POSITION_NAMES,
  POSTFLOP_ORDER,
  PREFLOP_ORDER,
  rangeCombos,
  rangeFraction,
} from '../engine'

/**
 * Hidden developer playground at /dev/engine: type any hands and board to see the
 * evaluator, equity calculator and range parser working.
 */

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

function CardRow({ cards, best, size = 'md' }: { cards: Card[]; best?: Card[]; size?: 'sm' | 'md' }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {cards.map((c) => (
        <PlayingCard key={c} card={c} size={size} tone={best ? (best.includes(c) ? 'highlight' : 'dim') : 'normal'} />
      ))}
    </div>
  )
}

function Field({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string }) {
  return (
    <label className="block">
      <span className="text-xs font-extrabold uppercase tracking-wider text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        autoCapitalize="off"
        className={`mt-1 w-full rounded-xl border-2 bg-surface px-3 py-2 font-mono text-base font-bold ${error ? 'border-coral' : 'border-line'}`}
      />
      {error && <span className="mt-1 block text-sm font-bold text-coral">{error}</span>}
    </label>
  )
}

function tryParse(text: string): { cards: Card[]; error?: string } {
  try {
    return { cards: parseCards(text) }
  } catch (e) {
    return { cards: [], error: (e as Error).message }
  }
}

type Analysis =
  | { ok: false; error: string }
  | { ok: true; equity: EquityReport; ms: number; hands: (HandResult | null)[] }

/** Evaluate both hands and their all-in equity; the elapsed time is shown for curiosity. */
function analyse(hero: Card[], villain: Card[], board: Card[]): Analysis {
  if (hero.length !== 2 || villain.length !== 2) return { ok: false, error: 'Each player needs exactly 2 cards.' }
  if (![0, 3, 4, 5].includes(board.length)) return { ok: false, error: 'Board needs 0, 3, 4 or 5 cards.' }
  try {
    const start = performance.now()
    const equity = calculateEquity([hero, villain], board)
    const ms = performance.now() - start
    const hands = board.length >= 3 ? [evaluate([...hero, ...board]), evaluate([...villain, ...board])] : [null, null]
    return { ok: true, equity, ms, hands }
  } catch (e) {
    return { ok: false, error: (e as Error).message }
  }
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-3xl border-2 border-line bg-surface p-4">
      <h2 className="mb-3 text-lg font-black">{title}</h2>
      {children}
    </section>
  )
}

function EquityLab() {
  const [heroText, setHero] = useState('As Ks')
  const [villainText, setVillain] = useState('Qh Qd')
  const [boardText, setBoard] = useState('Qs Js 2c 3h')

  const hero = useMemo(() => tryParse(heroText), [heroText])
  const villain = useMemo(() => tryParse(villainText), [villainText])
  const board = useMemo(() => tryParse(boardText), [boardText])

  const analysis = useMemo(() => {
    if (hero.error || villain.error || board.error) return null
    return analyse(hero.cards, villain.cards, board.cards)
  }, [hero, villain, board])

  const players = [
    { name: 'Hero', input: heroText, set: setHero, parsed: hero },
    { name: 'Villain', input: villainText, set: setVillain, parsed: villain },
  ]

  return (
    <Section title="Hand evaluator & equity">
      <div className="grid grid-cols-2 gap-3">
        {players.map((p) => (
          <Field key={p.name} label={p.name} value={p.input} onChange={p.set} error={p.parsed.error} />
        ))}
      </div>
      <div className="mt-3">
        <Field label="Board (0, 3, 4 or 5 cards)" value={boardText} onChange={setBoard} error={board.error} />
      </div>

      {board.cards.length > 0 && (
        <div className="mt-4">
          <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-muted">Board</p>
          <CardRow cards={board.cards} />
        </div>
      )}

      {analysis && !analysis.ok && <p className="mt-4 font-bold text-coral">{analysis.error}</p>}

      {analysis?.ok && (
        <div className="mt-4 space-y-4" data-testid="equity-results">
          {players.map((p, i) => {
            const eq = analysis.equity.players[i]
            const hand = analysis.hands[i]
            return (
              <div key={p.name}>
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{p.name}</p>
                    <p className="font-black">{hand ? hand.label : 'Preflop'}</p>
                  </div>
                  <p className="text-2xl font-black text-felt">{pct(eq.equity)}</p>
                </div>
                <div className="mt-1.5">
                  <CardRow cards={hand ? [...p.parsed.cards, ...board.cards] : p.parsed.cards} best={hand?.bestFive} size="sm" />
                </div>
                <div className="mt-2 h-3 overflow-hidden rounded-full bg-line" aria-hidden>
                  <div className="h-full rounded-full bg-felt" style={{ width: pct(eq.equity) }} />
                </div>
                <p className="mt-1 text-xs font-bold text-muted">
                  win {pct(eq.win)} · tie {pct(eq.tie)}
                </p>
              </div>
            )
          })}
          <p className="rounded-xl bg-bg px-3 py-2 text-xs font-bold text-muted">
            {analysis.equity.exact
              ? `Exact: all ${analysis.equity.samples.toLocaleString()} runouts enumerated`
              : `Monte Carlo estimate: ${analysis.equity.samples.toLocaleString()} random runouts`}{' '}
            · {analysis.ms.toFixed(0)} ms. Gold rings mark each player&apos;s best five cards.
          </p>
        </div>
      )}
    </Section>
  )
}

function RangeLab() {
  const [text, setText] = useState('22+, A2s+, KTs+, QTs+, JTs, T9s, 98s, ATo+, KJo+')
  const parsed = useMemo(() => {
    try {
      return { range: parseRange(text) }
    } catch (e) {
      return { range: new Set<string>(), error: (e as Error).message }
    }
  }, [text])

  const toggle = (hc: string) => {
    const next = new Set(parsed.range)
    if (next.has(hc)) next.delete(hc)
    else next.add(hc)
    setText(formatRange(next))
  }

  return (
    <Section title="Range notation">
      <Field label="Range (tap the grid to edit)" value={text} onChange={setText} error={parsed.error} />
      <p className="mt-2 text-sm font-bold">
        <span className="text-felt">{rangeCombos(parsed.range)} combos</span>
        <span className="text-muted"> · {pct(rangeFraction(parsed.range))} of all starting hands</span>
      </p>
      <div className="mt-3">
        <RangeGrid selected={parsed.range} onToggle={toggle} />
      </div>
    </Section>
  )
}

function PositionsLab() {
  return (
    <Section title="6-max acting order">
      {[
        ['Preflop', PREFLOP_ORDER],
        ['Flop / turn / river', POSTFLOP_ORDER],
      ].map(([label, order]) => (
        <div key={label as string} className="mb-3">
          <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-muted">{label as string}</p>
          <ol className="flex flex-wrap gap-1.5">
            {(order as readonly (keyof typeof POSITION_NAMES)[]).map((p, i) => (
              <li key={p} title={POSITION_NAMES[p]} className="rounded-lg bg-felt-soft px-2 py-1 text-sm font-black text-felt">
                {i + 1}. {p}
              </li>
            ))}
          </ol>
        </div>
      ))}
    </Section>
  )
}

export function EngineLab() {
  return (
    <div className="h-dvh overflow-y-auto">
      <div className="mx-auto max-w-md px-4 pb-10 pt-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-black">Engine lab</h1>
          <Link to="/" className="font-extrabold text-felt">
            ← Back
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted">Developer playground for the poker engine. Cards: As, Td, 7c… (s h d c).</p>
        <EquityLab />
        <RangeLab />
        <PositionsLab />
        <Section title="Bandit's moods">
          <div className="grid grid-cols-3 gap-2 text-center text-xs font-bold text-muted" data-testid="moods">
            {(['idle', 'happy', 'thinking', 'sad', 'celebrate'] as Mood[]).map((m) => (
              <div key={m}>
                <Bandit mood={m} size={96} />
                <p>{m}</p>
              </div>
            ))}
          </div>
        </Section>
      </div>
    </div>
  )
}
