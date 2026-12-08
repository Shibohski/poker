/** Tiny synthesized sound effects (Web Audio): no audio files to download or license. */

type SoundKind = 'correct' | 'wrong' | 'complete'

let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null
  ctx ??= new AudioContext()
  return ctx
}

function tone(ac: AudioContext, freq: number, start: number, duration: number, type: OscillatorType = 'sine', volume = 0.08) {
  const osc = ac.createOscillator()
  const gain = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0, ac.currentTime + start)
  gain.gain.linearRampToValueAtTime(volume, ac.currentTime + start + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration)
  osc.connect(gain).connect(ac.destination)
  osc.start(ac.currentTime + start)
  osc.stop(ac.currentTime + start + duration + 0.02)
}

export function playSound(kind: SoundKind): void {
  try {
    const ac = audio()
    if (!ac) return
    if (ac.state === 'suspended') void ac.resume()
    if (kind === 'correct') {
      tone(ac, 660, 0, 0.12, 'triangle')
      tone(ac, 990, 0.09, 0.18, 'triangle')
    } else if (kind === 'wrong') {
      tone(ac, 220, 0, 0.22, 'square', 0.04)
      tone(ac, 180, 0.12, 0.25, 'square', 0.04)
    } else {
      ;[523, 659, 784, 1047].forEach((f, i) => tone(ac, f, i * 0.09, 0.25, 'triangle'))
    }
  } catch {
    // Audio is a nicety; never let it break the lesson.
  }
}
