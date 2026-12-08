import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bandit } from '../components/Bandit'
import { buttonClass } from '../components/buttonClass'
import { Confetti } from '../components/Confetti'
import { PlayingCard } from '../components/PlayingCard'
import { mulberry32 } from '../engine/rng'
import { playSound } from '../game/sound'
import type { Rewards } from '../game/progress'
import { LessonComplete } from '../lesson/LessonComplete'
import type { LessonSummary } from '../lesson/session'
import { RewardList } from '../lesson/SessionScreens'
import { BOTS, botById, botMove, type BotStyle } from '../play/bot'
import { coachMove, type CoachNote } from '../play/coach'
import { act, bb, type HandState, newHand, potTotal, type Seat, type Street } from '../play/holdem'
import { describeAction, playerOptions } from '../play/options'
import { useProgress, useProgressStore } from '../store/progressStore'
import { NotFoundScreen } from './placeholders'

const HANDS = 5
const BOT_DELAY_MS = 650
const randomSeed = () => Math.floor(Math.random() * 2 ** 31)

function Avatar({ style, size = 'size-12' }: { style: BotStyle; size?: string }) {
  return (
    <span className={`grid ${size} shrink-0 place-items-center rounded-full border-b-4 border-ink/20 text-xl font-black text-white ${style.color}`} aria-hidden>
      {style.name[0]}
    </span>
  )
}

/** Practice → Play: pick an opponent. */
export function PlayLobby() {
  return (
    <div className="py-5">
      <section className="flex items-center gap-4 rounded-3xl border-2 border-line bg-surface p-4">
        <Bandit mood="thinking" size={88} />
        <div>
          <h1 className="text-2xl font-black">Play a match</h1>
          <p className="text-sm text-muted">5 hands heads-up, 100bb each hand, play chips only. Bandit coaches every decision you make.</p>
        </div>
      </section>
      <h2 className="mt-6 mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">Choose an opponent</h2>
      <ul className="space-y-3">
        {BOTS.map((b) => (
          <li key={b.id}>
            <Link to={`/play/${b.id}`} className="flex items-center gap-3 rounded-2xl border-2 border-b-4 border-line bg-surface p-3 active:translate-y-0.5" data-testid={`bot-${b.id}`}>
              <Avatar style={b} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2 font-black">
                  {b.name}
                  <span className="text-xs font-extrabold uppercase tracking-wide text-muted">{b.type}</span>
                </span>
                <span className="block text-sm text-muted">{b.blurb}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-muted">The coach uses simplified heads-up guidelines and equity against a random hand. It's a rule of thumb, not a solver.</p>
    </div>
  )
}

interface Decision extends CoachNote {
  hand: number
  street: Street
  action: string
}

const verdictStyle = {
  good: { chip: 'bg-felt text-white', label: 'Good' },
  ok: { chip: 'bg-gold text-ink', label: 'OK' },
  mistake: { chip: 'bg-coral text-white', label: 'Mistake' },
} as const

function Chips({ amount, label }: { amount: number; label: string }) {
  if (!amount) return <span className="h-6" />
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-ink/70 py-0.5 pr-2 pl-0.5 text-xs font-black text-white" aria-label={label}>
      <span className="size-4 rounded-full border-2 border-dashed border-white bg-gold" aria-hidden />
      {bb(amount)}
    </span>
  )
}

function DealerButton({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <span className="grid size-6 place-items-center rounded-full border-2 border-ink/20 bg-white text-[11px] font-black text-ink shadow" aria-label="Dealer button">
      D
    </span>
  )
}

function lastAction(s: HandState, seat: Seat): string | null {
  const a = [...s.actions].reverse().find((x) => x.seat === seat)
  return a && (a.street === s.street || s.result) ? describeAction(a) : null
}

function Table({ s, style, fourColor }: { s: HandState; style: BotStyle; fourColor: boolean }) {
  const reveal = s.result?.reason === 'showdown'
  const botSaid = lastAction(s, 1)
  return (
    <div className="flex flex-1 flex-col items-center justify-between gap-2 py-2" data-testid="play-table">
      {/* Bot */}
      <div className="flex w-full items-center gap-3">
        <Avatar style={style} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-black">{style.name}</p>
          <p className="text-sm font-bold text-muted tabular-nums">{bb(s.stacks[1])}bb</p>
        </div>
        {botSaid && (
          <span className="rounded-full bg-surface px-3 py-1 text-sm font-black shadow-sm ring-2 ring-line" data-testid="bot-action">
            {botSaid}
          </span>
        )}
        <DealerButton show={s.button === 1} />
      </div>
      <div className="flex items-center gap-1.5" aria-label={reveal ? 'Opponent cards' : 'Opponent cards, face down'}>
        {s.holes[1].map((c) => (
          <PlayingCard key={c} card={reveal ? c : undefined} faceDown={!reveal} size="sm" fourColor={fourColor} />
        ))}
      </div>
      <Chips amount={s.committed[1]} label={`Opponent bet ${bb(s.committed[1])} big blinds`} />

      {/* Felt */}
      <div className="w-full rounded-[2rem] border-[5px] border-gold-deep/70 bg-felt px-3 py-4 shadow-inner">
        <p className="mb-2 text-center text-sm font-black uppercase tracking-wider text-white/85" data-testid="pot">
          Pot {bb(s.result ? s.result.pot : potTotal(s))}bb
        </p>
        <div className="flex justify-center gap-1.5" aria-label="Board">
          {Array.from({ length: 5 }, (_, i) =>
            s.board[i] === undefined ? (
              <span key={i} className="aspect-[5/7] w-14 rounded-lg border-2 border-dashed border-white/25" aria-hidden />
            ) : (
              <PlayingCard key={i} card={s.board[i]} fourColor={fourColor} />
            ),
          )}
        </div>
      </div>

      <Chips amount={s.committed[0]} label={`Your bet ${bb(s.committed[0])} big blinds`} />
      <div className="flex items-center gap-1.5" aria-label="Your cards">
        {s.holes[0].map((c) => (
          <PlayingCard key={c} card={c} size="lg" fourColor={fourColor} />
        ))}
      </div>
      <div className="flex items-center gap-2 font-black">
        <DealerButton show={s.button === 0} />
        You · <span className="tabular-nums">{bb(s.stacks[0])}bb</span>
      </div>
    </div>
  )
}

function CoachCard({ d }: { d: Decision }) {
  const v = verdictStyle[d.verdict]
  return (
    <div className="rounded-2xl border-2 border-line bg-surface p-3" data-testid="coach" data-verdict={d.verdict}>
      <p className="flex items-center gap-2 font-black">
        <span className={`rounded-full px-2 py-0.5 text-xs uppercase tracking-wide ${v.chip}`}>{v.label}</span>
        {d.title}
        <span className="ml-auto text-xs font-bold text-muted">You: {d.action}</span>
      </p>
      <p className="mt-1 text-sm text-muted">{d.detail}</p>
    </div>
  )
}

function resultText(s: HandState, style: BotStyle): string {
  const r = s.result!
  const won = r.net[0]
  if (r.reason === 'fold') return r.winners[0] === 0 ? `${style.name.split(' ')[0]} folds. You win ${bb(won)}bb.` : `You fold and lose ${bb(-won)}bb.`
  const hands = `You: ${r.hands![0]}. ${style.name.split(' ')[0]}: ${r.hands![1]}.`
  if (r.winners.length === 2) return `Split pot. ${hands}`
  return r.winners[0] === 0 ? `You win ${bb(won)}bb! ${hands}` : `You lose ${bb(-won)}bb. ${hands}`
}

/** A 5-hand heads-up match against one bot, with the coach grading each decision. */
export function MatchScreen() {
  const { botId = '' } = useParams()
  const style = botById(botId)
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const p = useProgress()
  const completeSession = useProgressStore((st) => st.completeSession)
  const { soundOn, fourColorDeck } = p.settings

  // ?seed=123 makes the deal and the bot reproducible (used by end-to-end tests).
  const [seed] = useState(() => Number(params.get('seed')) || randomSeed())
  const deal = (n: number) => newHand(mulberry32(seed + n * 7919), (n % 2 === 0 ? 0 : 1) as Seat)
  const [handNo, setHandNo] = useState(0)
  const [hand, setHand] = useState<HandState>(() => deal(0))
  const [decisions, setDecisions] = useState<Decision[]>([])
  const [results, setResults] = useState<number[]>([])
  const [done, setDone] = useState<{ summary: LessonSummary; rewards: Rewards; net: number } | null>(null)
  const [started] = useState(() => Date.now())
  const rngFor = (salt: number) => mulberry32((seed ^ (handNo * 1000 + hand.actions.length * 7 + salt)) >>> 0)

  // The bot acts after a short pause.
  useEffect(() => {
    if (!style || hand.result || hand.toAct !== 1) return
    const t = setTimeout(() => {
      setHand((h) => act(h, botMove(h, style, mulberry32((seed ^ (handNo * 1000 + h.actions.length * 7 + 1)) >>> 0))))
    }, BOT_DELAY_MS)
    return () => clearTimeout(t)
  }, [hand, style, seed, handNo])

  useEffect(() => {
    if (hand.result && soundOn) playSound(hand.result.net[0] > 0 ? 'correct' : hand.result.net[0] < 0 ? 'wrong' : 'complete')
  }, [hand.result, soundOn])

  const options = useMemo(() => playerOptions(hand), [hand])
  if (!style) return <NotFoundScreen />

  const net = results.reduce((a, b) => a + b, 0) + (hand.result ? hand.result.net[0] : 0)
  const handDecisions = decisions.filter((d) => d.hand === handNo)
  const last = handDecisions.at(-1)

  const onMove = (move: (typeof options)[number]['move'], label: string) => {
    const n = coachMove(hand, move, rngFor(2))
    setDecisions((ds) => [...ds, { ...n, hand: handNo, street: hand.street, action: label }])
    setHand(act(hand, move))
  }

  const next = () => {
    const finished = [...results, hand.result!.net[0]]
    if (handNo + 1 < HANDS) {
      setResults(finished)
      setHandNo(handNo + 1)
      setHand(deal(handNo + 1))
      return
    }
    const log = decisions.map((d, i) => ({ itemId: `play-${i}`, concepts: [], correct: d.verdict !== 'mistake' }))
    const mistakes = log.filter((l) => !l.correct).length
    const summary: LessonSummary = {
      accuracy: log.length ? (log.length - mistakes) / log.length : 1,
      mistakes,
      exercises: log.length,
      durationMs: Date.now() - started,
      log,
    }
    const rewards = completeSession({ kind: 'play', lessonIds: [], summary })
    if (soundOn) playSound('complete')
    setDone({ summary, rewards, net: finished.reduce((a, b) => a + b, 0) })
  }

  if (done) {
    const mistakes = decisions.filter((d) => d.verdict === 'mistake')
    return (
      <>
        <Confetti />
        <LessonComplete
          heading={done.summary.mistakes ? 'Match complete!' : 'Flawless match!'}
          title={`vs ${style.name}: ${done.net >= 0 ? '+' : ''}${bb(done.net)}bb`}
          summary={done.summary}
          xp={done.rewards.xp.total}
          hero={<Bandit mood="celebrate" size={130} />}
          extra={
            <>
              <RewardList rewards={done.rewards} freezes={p.streak.freezes} />
              {mistakes.length > 0 && (
                <div className="mt-6 w-full max-w-md text-left">
                  <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">Review your mistakes</h2>
                  <div className="space-y-2">
                    {mistakes.map((d, i) => (
                      <CoachCard key={i} d={d} />
                    ))}
                  </div>
                </div>
              )}
            </>
          }
          onContinue={() => navigate('/practice/play')}
        />
      </>
    )
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-md items-center gap-3 px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <Link to="/practice/play" className="text-2xl font-black text-muted" aria-label="Quit match">
          ✕
        </Link>
        <p className="flex-1 font-black">
          Hand {handNo + 1} of {HANDS}
        </p>
        <p className={`font-black tabular-nums ${net > 0 ? 'text-felt' : net < 0 ? 'text-coral' : 'text-muted'}`} data-testid="net">
          {net > 0 ? '+' : ''}
          {bb(net)}bb
        </p>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto px-4">
        <Table s={hand} style={style} fourColor={fourColorDeck} />
      </main>
      <footer className="border-t-2 border-line px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md flex-col gap-3">
          {last && <CoachCard d={last} />}
          {hand.result ? (
            <>
              <p className="text-center font-black" data-testid="hand-result">
                {resultText(hand, style)}
              </p>
              <button type="button" className={buttonClass('primary', true)} onClick={next} data-testid="next-hand">
                {handNo + 1 < HANDS ? 'Next hand' : 'See results'}
              </button>
            </>
          ) : hand.toAct === 0 ? (
            <div className="grid grid-cols-2 gap-2" data-testid="actions">
              {options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  data-testid={`act-${o.id}`}
                  className={buttonClass(o.id === 'fold' ? 'ghost' : o.id === 'passive' ? 'primary' : 'gold', true, '!min-h-11 !px-2 !py-2 !text-sm')}
                  onClick={() => onMove(o.move, o.label)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          ) : (
            <p className="py-3 text-center font-bold text-muted" data-testid="bot-thinking">
              {style.name.split(' ')[0]} is thinking…
            </p>
          )}
        </div>
      </footer>
    </div>
  )
}
