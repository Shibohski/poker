import type { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  title: string
  phase: string
  items: string[]
}

/** Placeholder for screens that are wired up in a later build phase. */
export function ComingSoon({ icon, title, phase, items }: Props) {
  return (
    <section className="mt-6 rounded-3xl border-2 border-line bg-surface p-6 text-center">
      <div className="mx-auto mb-3 grid size-20 place-items-center rounded-full bg-felt-soft text-felt">{icon}</div>
      <h1 className="text-2xl font-black">{title}</h1>
      <p className="mt-1 text-sm font-bold uppercase tracking-wide text-gold-deep">Arrives in {phase}</p>
      <ul className="mt-4 space-y-2 text-left text-muted">
        {items.map((item) => (
          <li key={item} className="flex gap-2">
            <span className="mt-2 size-2 shrink-0 rounded-full bg-felt" aria-hidden />
            {item}
          </li>
        ))}
      </ul>
    </section>
  )
}
