import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Bandit } from '../components/Bandit'
import { buttonClass } from '../components/buttonClass'
import { BoltIcon, FlameIcon, HeartIcon, StarIcon, TrophyIcon } from '../components/icons'
import { badgeById } from '../game/badges'
import { msUntilNextHeart, type HeartsState } from '../game/hearts'
import { formatCountdown } from '../game/path'
import type { Rewards } from '../game/progress'
import { useNow } from './useNow'

function RewardLine({ icon, tone, children }: { icon: ReactNode; tone: string; children: ReactNode }) {
  return (
    <li className={`flex items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 py-2.5 text-left font-extrabold ${tone}`}>
      {icon}
      <span className="text-ink">{children}</span>
    </li>
  )
}

/** The celebratory list under the lesson-complete stats. */
export function RewardList({ rewards, freezes }: { rewards: Rewards; freezes: number }) {
  const lines: ReactNode[] = []
  if (rewards.xp.perfect) lines.push(<RewardLine key="perfect" icon={<StarIcon size={22} />} tone="text-gold-deep">Perfect bonus +{rewards.xp.perfect} XP</RewardLine>)
  if (rewards.xp.combo) lines.push(<RewardLine key="combo" icon={<BoltIcon size={22} />} tone="text-gold-deep">Combo bonus +{rewards.xp.combo} XP</RewardLine>)
  if (rewards.goalJustMet) lines.push(<RewardLine key="goal" icon={<BoltIcon size={22} />} tone="text-felt">Daily goal complete!</RewardLine>)
  if (rewards.streakExtended)
    lines.push(
      <RewardLine key="streak" icon={<FlameIcon size={22} />} tone="text-coral">
        {rewards.streak}-day streak!
      </RewardLine>,
    )
  if (rewards.freezeEarned)
    lines.push(
      <RewardLine key="freeze" icon={<FlameIcon size={22} />} tone="text-sky">
        Streak freeze earned ({freezes} held)
      </RewardLine>,
    )
  if (rewards.levelUp) lines.push(<RewardLine key="level" icon={<StarIcon size={22} />} tone="text-felt">Level {rewards.levelUp} reached!</RewardLine>)
  for (const id of rewards.badges) {
    const b = badgeById(id)
    if (b) lines.push(<RewardLine key={id} icon={<TrophyIcon size={22} />} tone="text-gold-deep">Badge earned: {b.title}</RewardLine>)
  }
  if (rewards.heartGained) lines.push(<RewardLine key="heart" icon={<HeartIcon size={22} />} tone="text-coral">+1 heart for practising</RewardLine>)
  if (!lines.length) return null
  return (
    <ul className="mt-6 w-full max-w-md space-y-2" data-testid="rewards">
      {lines}
    </ul>
  )
}

/** Shown when a lesson can't start (or continue) because every heart is gone. */
export function OutOfHearts({ hearts, onBack, onUnlimited }: { hearts: HeartsState; onBack?: () => void; onUnlimited?: () => void }) {
  const now = useNow()
  const wait = msUntilNextHeart(hearts, now)
  return (
    <div className="fixed inset-0 z-40 flex h-dvh flex-col bg-bg" data-testid="out-of-hearts">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
        <Bandit mood="sad" size={150} />
        <h1 className="mt-4 text-3xl font-black">Out of hearts</h1>
        <p className="mt-2 text-lg text-muted">
          Every pro takes a break. Your next heart arrives in <strong className="text-ink">{wait === null ? 'a moment' : formatCountdown(wait)}</strong>.
        </p>
        <p className="mt-2 text-sm text-muted">A practice session earns a heart right away. Or turn on unlimited hearts and keep going: you can switch it back any time.</p>
      </div>
      <div className="border-t-2 border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-md flex-col gap-3">
          {onUnlimited && (
            <button type="button" onClick={onUnlimited} className={buttonClass('gold', true)}>
              Turn on unlimited hearts
            </button>
          )}
          <Link to="/practice" className={buttonClass('primary', true)}>
            Practice to earn a heart
          </Link>
          {onBack ? (
            <button type="button" onClick={onBack} className={buttonClass('ghost', true)}>
              Back to path
            </button>
          ) : (
            <Link to="/" className={buttonClass('ghost', true)}>
              Back to path
            </Link>
          )}
        </div>
      </div>
    </div>
  )
}

/** A test-out ended with too many mistakes. */
export function TestOutFailed({ unitTitle }: { unitTitle: string }) {
  return (
    <div className="flex h-dvh flex-col" data-testid="testout-failed">
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
        <Bandit mood="thinking" size={150} />
        <h1 className="mt-4 text-3xl font-black">Not this time</h1>
        <p className="mt-2 text-lg text-muted">
          A test-out allows two mistakes. Work through <strong className="text-ink">{unitTitle}</strong> lesson by lesson, or try again any time. No hearts were lost.
        </p>
      </div>
      <div className="border-t-2 border-line px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-md">
          <Link to="/" className={buttonClass('primary', true)}>
            Back to path
          </Link>
        </div>
      </div>
    </div>
  )
}
