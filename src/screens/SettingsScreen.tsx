import { type ChangeEvent, type ReactNode, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { PlayingCard } from '../components/PlayingCard'
import { CHART_NOTE } from '../content/ranges/6max-100bb'
import { parseCards } from '../engine/cards'
import { ChoiceTile } from '../exercises/common'
import { type Backup, parseBackup } from '../game/backup'
import { DAILY_GOALS, newProgress, PROGRESS_VERSION } from '../game/progress'
import { useProgress, useProgressStore } from '../store/progressStore'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-extrabold uppercase tracking-widest text-muted">{title}</h2>
      {children}
    </section>
  )
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-4 py-3">
      <span>
        <span className="block font-bold">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className="relative h-8 w-14 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-felt peer-focus-visible:outline-3 peer-focus-visible:outline-sky after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-6"
      />
    </label>
  )
}

export function SettingsScreen() {
  const p = useProgress()
  const update = useProgressStore((s) => s.updateSettings)
  const replace = useProgressStore((s) => s.replace)
  const fileRef = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const exportProgress = () => {
    const backup: Backup = { app: 'felt', version: PROGRESS_VERSION, exportedAt: new Date().toISOString(), progress: p }
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `felt-progress-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setMessage({ ok: true, text: 'Progress exported.' })
  }

  const importProgress = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const next = parseBackup(await file.text())
      replace({ ...next, onboarded: true })
      setMessage({ ok: true, text: `Imported: ${next.xp.total} XP, ${Object.keys(next.lessons).length} lessons.` })
    } catch (err) {
      setMessage({ ok: false, text: err instanceof SyntaxError ? "That file isn't valid JSON." : (err as Error).message })
    }
  }

  return (
    <div className="space-y-6 py-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Settings</h1>
        <Link to="/profile" className="font-extrabold text-felt">
          Done
        </Link>
      </div>

      <Section title="Daily goal">
        <div className="grid grid-cols-2 gap-2.5" role="group" aria-label="Daily goal">
          {DAILY_GOALS.map((g) => (
            <ChoiceTile key={g.xp} state={p.settings.dailyGoalXp === g.xp ? 'selected' : 'idle'} onClick={() => update({ dailyGoalXp: g.xp })} center>
              <span className="block">{g.label}</span>
              <span className="block text-sm text-muted">{g.xp} XP / day</span>
            </ChoiceTile>
          ))}
        </div>
      </Section>

      <Section title="Lessons">
        <div className="divide-y-2 divide-line rounded-2xl border-2 border-line bg-surface">
          <Toggle label="Hearts" hint="Lose a heart per mistake. Off = unlimited mistakes." checked={p.settings.heartsEnabled} onChange={(v) => update({ heartsEnabled: v })} />
          <Toggle label="Sound effects" hint="Chimes for right and wrong answers." checked={p.settings.soundOn} onChange={(v) => update({ soundOn: v })} />
          <Toggle label="Four-color deck" hint="Diamonds blue, clubs green: easier to read flushes." checked={p.settings.fourColorDeck} onChange={(v) => update({ fourColorDeck: v })} />
          <div className="flex justify-center gap-1.5 px-4 py-3" aria-label="Deck preview">
            {parseCards('As Kh Qd Jc').map((c) => (
              <PlayingCard key={c} card={c} size="sm" fourColor={p.settings.fourColorDeck} />
            ))}
          </div>
        </div>
      </Section>

      <Section title="Your data">
        <p className="mb-3 text-sm text-muted">Progress is saved on this device only. Export a backup to move it or keep it safe.</p>
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="ghost" onClick={exportProgress}>
            Export
          </Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>
            Import
          </Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importProgress} data-testid="import-file" />
        {message && (
          <p role="status" className={`mt-3 rounded-xl px-3 py-2 text-sm font-bold ${message.ok ? 'bg-felt-soft text-felt' : 'bg-coral-soft text-coral'}`}>
            {message.text}
          </p>
        )}
        <button type="button" onClick={() => setConfirmReset(true)} className="mt-4 w-full py-2 font-extrabold uppercase tracking-wide text-coral">
          Reset all progress
        </button>
      </Section>

      <Section title="About">
        <p className="text-sm text-muted">
          Felt teaches No-Limit Texas Hold&apos;em with play money only: no purchases, no wagering, no gambling links. {CHART_NOTE}
        </p>
      </Section>

      {confirmReset && (
        <div className="fixed inset-0 z-20 flex items-end bg-black/40" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="w-full rounded-t-3xl bg-surface p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto max-w-md text-center">
              <h2 id="reset-title" className="text-xl font-black">
                Reset everything?
              </h2>
              <p className="mt-1 text-muted">XP, streak, badges and lesson progress will be erased. This can&apos;t be undone.</p>
              <Button block className="mt-5" onClick={() => setConfirmReset(false)} autoFocus>
                Keep my progress
              </Button>
              <Button block variant="danger" className="mt-3" onClick={() => replace(newProgress())}>
                Reset
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
