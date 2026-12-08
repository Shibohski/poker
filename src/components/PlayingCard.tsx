import { type Card, cardName, rankOf, suitOf } from '../engine/cards'

/** Suit shapes drawn in a 24×24 box (original paths, no font glyphs, so they render the same everywhere). */
function SuitShape({ suit, x, y, size, color }: { suit: number; x: number; y: number; size: number; color: string }) {
  const s = size / 24
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color}>
      {suit === 0 && (
        <path d="M12 2c-1 3-8 6.5-8 11 0 2.8 2.2 4.5 4.6 4.5 1.4 0 2.4-.5 2.7-1-.4 2-1.3 3.4-2.6 4.5h6.6c-1.3-1.1-2.2-2.5-2.6-4.5.3.5 1.3 1 2.7 1 2.4 0 4.6-1.7 4.6-4.5 0-4.5-7-8-8-11z" />
      )}
      {suit === 1 && <path d="M12 21.5s-9-5.6-9-12A5 5 0 0 1 12 6.6 5 5 0 0 1 21 9.5c0 6.4-9 12-9 12z" />}
      {suit === 2 && <path d="M12 1.5 20.5 12 12 22.5 3.5 12z" />}
      {suit === 3 && (
        <>
          <circle cx="12" cy="7" r="4.6" />
          <circle cx="6.6" cy="13.6" r="4.6" />
          <circle cx="17.4" cy="13.6" r="4.6" />
          <path d="M12 10.5 9.6 22h4.8z" />
        </>
      )}
    </g>
  )
}

const TWO_COLOR = ['#1F2A24', '#D62F35', '#D62F35', '#1F2A24']
const FOUR_COLOR = ['#1F2A24', '#D62F35', '#2F6FED', '#178A48']

const SIZES = { xs: 'w-8', sm: 'w-11', md: 'w-14', lg: 'w-20' } as const

export interface PlayingCardProps {
  card?: Card
  size?: keyof typeof SIZES
  fourColor?: boolean
  faceDown?: boolean
  /** Visual emphasis: part of the best hand, selected by the player, or de-emphasised. */
  tone?: 'normal' | 'highlight' | 'selected' | 'dim'
  /** Hide from assistive tech when a parent (e.g. a button) already names the card. */
  decorative?: boolean
}

export function PlayingCard({ card, size = 'md', fourColor = false, faceDown = false, tone = 'normal', decorative = false }: PlayingCardProps) {
  const a11y = decorative ? { 'aria-hidden': true } : { role: 'img' }
  const toneClass = {
    normal: '',
    highlight: 'ring-3 ring-gold rounded-[12%]',
    selected: 'ring-3 ring-sky rounded-[12%] -translate-y-2',
    dim: 'opacity-35 saturate-50',
  }[tone]

  if (faceDown || card === undefined) {
    return (
      <svg viewBox="0 0 50 70" className={`${SIZES[size]} shrink-0 drop-shadow-sm transition`} {...a11y} aria-label="Face-down card">
        <rect x="1" y="1" width="48" height="68" rx="6" fill="#0F7A4F" stroke="#0A5A3A" strokeWidth="2" />
        <rect x="6" y="6" width="38" height="58" rx="3" fill="none" stroke="#F5B82E" strokeWidth="1.5" strokeDasharray="3 2.5" />
        <SuitShape suit={0} x={17} y={27} size={16} color="#F5B82E" />
      </svg>
    )
  }

  const rank = rankOf(card)
  const suit = suitOf(card)
  const color = (fourColor ? FOUR_COLOR : TWO_COLOR)[suit]
  const rankText = rank === 10 ? '10' : '23456789TJQKA'[rank - 2]

  return (
    <svg
      viewBox="0 0 50 70"
      className={`${SIZES[size]} shrink-0 drop-shadow-sm transition ${toneClass}`}
      {...a11y}
      aria-label={decorative ? undefined : cardName(card)}
    >
      <rect x="1" y="1" width="48" height="68" rx="6" fill="#FFFFFF" stroke="#D9D3C6" strokeWidth="1.5" />
      <text
        x="5"
        y="20"
        fill={color}
        fontSize={rank === 10 ? 17 : 21}
        fontWeight={900}
        letterSpacing={rank === 10 ? -1.5 : 0}
        fontFamily="Nunito, ui-rounded, system-ui, sans-serif"
      >
        {rankText}
      </text>
      <SuitShape suit={suit} x={5.5} y={23} size={11} color={color} />
      <SuitShape suit={suit} x={18} y={34} size={28} color={color} />
    </svg>
  )
}
