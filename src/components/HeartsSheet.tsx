import { useEffect, useRef } from 'react'
import { MAX_HEARTS, msUntilNextHeart } from '../game/hearts'
import { formatCountdown } from '../game/path'
import { useNow } from '../lesson/useNow'
import { useProgress, useProgressStore } from '../store/progressStore'
import { HeartIcon } from './icons'
import { Toggle } from './Toggle'
import { UNLIMITED_HEARTS_HINT } from './heartsText'

/** Bottom sheet from the top-bar hearts: how many are left, and the unlimited-hearts switch. */
export function HeartsSheet({ onClose }: { onClose: () => void }) {
  const p = useProgress()
  const update = useProgressStore((s) => s.updateSettings)
  const now = useNow()
  const unlimited = !p.settings.heartsEnabled
  const wait = msUntilNextHeart(p.hearts, now)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="hearts-title"
        className="w-full max-w-md rounded-t-3xl border-2 border-b-0 border-line bg-bg px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
        data-testid="hearts-sheet"
      >
        <div className="flex items-center justify-between">
          <h2 id="hearts-title" className="text-xl font-black">
            Hearts
          </h2>
          <button ref={closeRef} type="button" onClick={onClose} className="text-2xl font-black text-muted" aria-label="Close">
            ✕
          </button>
        </div>
        <div className="mt-3 flex items-center gap-1" aria-hidden>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <span key={i} className={unlimited || i < p.hearts.count ? 'text-coral' : 'text-line'}>
              <HeartIcon size={30} />
            </span>
          ))}
          {unlimited && <span className="ml-1 text-2xl font-black text-coral">∞</span>}
        </div>
        <p className="mt-2 text-sm text-muted">
          {unlimited
            ? 'Unlimited hearts are on: make as many mistakes as you need.'
            : p.hearts.count >= MAX_HEARTS
              ? 'Full hearts. Each mistake in a lesson costs one.'
              : `${p.hearts.count} of ${MAX_HEARTS} left. Next heart in ${wait === null ? 'a moment' : formatCountdown(wait)}, or finish a practice session for one now.`}
        </p>
        <div className="mt-3 rounded-2xl border-2 border-line bg-surface">
          <Toggle label="Unlimited hearts" hint={UNLIMITED_HEARTS_HINT} checked={unlimited} onChange={(v) => update({ heartsEnabled: !v })} />
        </div>
      </div>
    </div>
  )
}
