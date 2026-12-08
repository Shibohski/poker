export type ButtonVariant = 'primary' | 'gold' | 'danger' | 'ghost'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-felt text-white border-felt-deep',
  gold: 'bg-gold text-ink border-gold-deep',
  danger: 'bg-coral text-white border-coral-deep',
  ghost: 'bg-surface text-ink border-line border-2',
}

/** Chunky "3D" button styling: a thick bottom border that collapses when pressed. Also used by links. */
export function buttonClass(variant: ButtonVariant = 'primary', block = false, extra = '') {
  return [
    'inline-flex min-h-12 items-center justify-center rounded-2xl border-b-4 px-5 py-3 text-base font-extrabold uppercase tracking-wide',
    'transition-[transform,border-width] duration-75 active:translate-y-1 active:border-b-0',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:active:translate-y-0 disabled:active:border-b-4',
    'focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-sky',
    variants[variant],
    block ? 'w-full' : '',
    extra,
  ].join(' ')
}
