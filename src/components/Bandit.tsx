import { motion, type TargetAndTransition } from 'motion/react'

/**
 * Bandit: Felt's mascot, an original poker-faced raccoon in a green dealer's visor.
 * (The raccoon's natural "mask" is the pun.)
 */

export type Mood = 'idle' | 'happy' | 'thinking' | 'sad' | 'celebrate'

const INK = '#1F2A24'
const FUR = '#9AA1AB'
const FUR_DARK = '#6E7580'
const MASK = '#2B2F36'
const CREAM = '#F4F1EA'

function Eyes({ mood }: { mood: Mood }) {
  if (mood === 'happy' || mood === 'celebrate') {
    return (
      <g stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" fill="none">
        <path d="M37 64 Q44 56 51 64" />
        <path d="M69 64 Q76 56 83 64" />
      </g>
    )
  }
  const dx = mood === 'thinking' ? 2 : 0
  const dy = mood === 'thinking' ? -2.5 : mood === 'sad' ? 1.5 : 0
  return (
    <g>
      {[44, 76].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy={63} r={7.5} fill="#FFFFFF" />
          <circle cx={cx + 1 + dx} cy={64 + dy} r={4} fill={INK} />
          <circle cx={cx + 2.5 + dx} cy={62 + dy} r={1.4} fill="#FFFFFF" />
        </g>
      ))}
      {mood === 'sad' && (
        <g fill={MASK}>
          {/* lids droop at the outer corners: worried, not angry */}
          <path d="M35 61 L53 56.5 L53 54 L35 54 Z" />
          <path d="M85 61 L67 56.5 L67 54 L85 54 Z" />
        </g>
      )}
    </g>
  )
}

function Mouth({ mood }: { mood: Mood }) {
  const stroke = { stroke: INK, strokeWidth: 3, strokeLinecap: 'round' as const, fill: 'none' }
  switch (mood) {
    case 'celebrate':
      return (
        <g>
          <path d="M50 85 Q60 101 70 85 Z" fill="#7A2E3A" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M55 92 Q60 97 65 92" fill="#E5737F" />
        </g>
      )
    case 'happy':
      return <path d="M50 85 Q60 96 70 85" {...stroke} />
    case 'thinking':
      return <path d="M54 89 Q60 88 67 86" {...stroke} />
    case 'sad':
      return <path d="M51 92 Q60 84 69 92" {...stroke} />
    default:
      return <path d="M52 86 Q60 92 68 86" {...stroke} />
  }
}

const MOTION: Record<Mood, TargetAndTransition> = {
  idle: { y: [0, -2, 0], transition: { duration: 3, repeat: Infinity, ease: 'easeInOut' } },
  happy: { rotate: [0, -6, 6, 0], transition: { duration: 0.8 } },
  thinking: { rotate: 4, transition: { duration: 0.4 } },
  sad: { y: 4, rotate: -3, transition: { duration: 0.5 } },
  celebrate: { y: [0, -14, 0, -8, 0], transition: { duration: 1.1, ease: 'easeOut' } },
}

export function Bandit({ mood = 'idle', size = 120, className = '' }: { mood?: Mood; size?: number; className?: string }) {
  return (
    <motion.div key={mood} animate={MOTION[mood]} className={`inline-block ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size} role="img" aria-label={`Bandit the raccoon looks ${mood}`}>
        {/* sparkles */}
        {mood === 'celebrate' && (
          <g fill="#F5B82E">
            <path d="M12 20 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
            <path d="M104 14 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" />
            <path d="M108 70 l2 4 4 2 -4 2 -2 4 -2 -4 -4 -2 4 -2z" />
          </g>
        )}
        {/* ears */}
        <path d="M20 50 Q18 22 34 18 Q44 26 50 38 Z" fill={FUR_DARK} />
        <path d="M100 50 Q102 22 86 18 Q76 26 70 38 Z" fill={FUR_DARK} />
        <path d="M27 44 Q27 28 34 25 Q40 31 43 39 Z" fill="#E9B7C1" />
        <path d="M93 44 Q93 28 86 25 Q80 31 77 39 Z" fill="#E9B7C1" />
        {/* head + cheek fluff */}
        <path d="M14 66 Q14 30 60 28 Q106 30 106 66 Q108 80 98 88 L104 92 Q90 104 60 106 Q30 104 16 92 L22 88 Q12 80 14 66 Z" fill={FUR} />
        {/* forehead stripe */}
        <path d="M60 34 Q55 44 56 54 L64 54 Q65 44 60 34 Z" fill={FUR_DARK} />
        {/* muzzle */}
        <ellipse cx="60" cy="84" rx="25" ry="17" fill={CREAM} />
        {/* bandit mask + white brows */}
        <path d="M16 63 Q26 47 46 51 Q55 53 60 58 Q65 53 74 51 Q94 47 104 63 Q96 76 76 73 Q66 71 60 66 Q54 71 44 73 Q24 76 16 63 Z" fill={MASK} />
        <path d="M28 49 Q38 42 50 47" stroke={CREAM} strokeWidth="4" strokeLinecap="round" fill="none" />
        <path d="M92 49 Q82 42 70 47" stroke={CREAM} strokeWidth="4" strokeLinecap="round" fill="none" />
        <Eyes mood={mood} />
        {mood === 'sad' && <path d="M84 72 q3 6 0 9 q-3 -3 0 -9z" fill="#6FB7FF" />}
        {/* nose */}
        <ellipse cx="60" cy="76" rx="6.5" ry="4.5" fill={INK} />
        <ellipse cx="58" cy="74.5" rx="2" ry="1.2" fill="#FFFFFF" opacity=".5" />
        <Mouth mood={mood} />
        {/* dealer's visor */}
        <path d="M22 40 Q60 12 98 40 L92 44 Q60 24 28 44 Z" fill="#0F7A4F" />
        <path d="M17 41 Q60 30 103 41 Q100 48 60 44 Q20 48 17 41 Z" fill="#0A5A3A" />
        <path d="M24 39 Q60 15 96 39" stroke="#F5B82E" strokeWidth="2.5" fill="none" />
      </svg>
    </motion.div>
  )
}
