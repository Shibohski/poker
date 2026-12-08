import { beforeEach, describe, expect, it } from 'vitest'
import { newProgress } from '../game/progress'
import type { LessonSummary } from '../lesson/LessonPlayer'
import { useProgressStore } from './progressStore'

const T0 = new Date(2026, 5, 1, 9).getTime()
const summary = (mistakes = 0): LessonSummary => ({
  accuracy: mistakes ? 0.8 : 1,
  mistakes,
  exercises: 8,
  durationMs: 120_000,
  log: Array.from({ length: 8 }, (_, i) => ({ itemId: `x${i}`, concepts: ['rankings.order'], correct: i >= mistakes })),
})

describe('progress store', () => {
  beforeEach(() => useProgressStore.setState({ progress: { ...newProgress(T0), onboarded: true } }))

  it('completing a lesson awards XP, records the lesson and meets the daily goal', () => {
    const rewards = useProgressStore.getState().completeSession({ kind: 'lesson', lessonIds: ['u1l1'], summary: summary() }, T0)
    const p = useProgressStore.getState().progress
    expect(rewards.xp.total).toBe(10 + 5 + 2) // base + perfect + one 5-combo
    expect(p.xp.total).toBe(17)
    expect(p.lessons.u1l1.completions).toBe(1)
    expect(rewards.goalJustMet).toBe(false) // default goal is 20
    const again = useProgressStore.getState().completeSession({ kind: 'lesson', lessonIds: ['u1l1'], summary: summary() }, T0 + 60_000)
    expect(again.goalJustMet).toBe(true)
    expect(again.streakExtended).toBe(true)
    expect(useProgressStore.getState().progress.streak.current).toBe(1)
  })

  it('wrong answers cost hearts only when hearts are on', () => {
    const { loseHeart, updateSettings } = useProgressStore.getState()
    loseHeart(T0)
    expect(useProgressStore.getState().progress.hearts.count).toBe(4)
    updateSettings({ heartsEnabled: false })
    loseHeart(T0)
    expect(useProgressStore.getState().progress.hearts.count).toBe(4)
  })

  it('refresh refills hearts over time', () => {
    const s = useProgressStore.getState()
    s.loseHeart(T0)
    s.loseHeart(T0)
    s.refresh(T0 + 4 * 3600_000 + 1)
    expect(useProgressStore.getState().progress.hearts.count).toBe(4)
  })
})
