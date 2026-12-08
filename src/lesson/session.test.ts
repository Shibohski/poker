import { describe, expect, it } from 'vitest'
import type { LessonItem } from '../content/schema'
import { accuracy, advance, currentItem, progress, startSession, submit } from './session'

const mc = (id: string): LessonItem => ({
  kind: 'multipleChoice',
  id,
  concepts: ['c'],
  prompt: id,
  options: [{ text: 'yes' }, { text: 'no' }],
  answer: 0,
})
const tip: LessonItem = { kind: 'tip', id: 't', title: 'Tip', body: '...' }
const right = { correct: true, solution: 'yes' }
const wrong = { correct: false, solution: 'yes' }

describe('lesson session', () => {
  it('walks through tips and exercises to done', () => {
    let s = startSession([tip, mc('a'), mc('b')])
    expect(currentItem(s)?.id).toBe('t')
    s = advance(s)
    expect(progress(s)).toBeCloseTo(1 / 3)
    s = advance(submit(s, right))
    s = advance(submit(s, right))
    expect(s.status).toBe('done')
    expect(accuracy(s)).toBe(1)
  })

  it('re-queues a missed exercise at the end until answered correctly', () => {
    let s = startSession([mc('a'), mc('b')])
    s = advance(submit(s, wrong)) // a missed → back of queue
    expect(currentItem(s)?.id).toBe('b')
    expect(progress(s)).toBe(0)
    s = advance(submit(s, right))
    expect(currentItem(s)?.id).toBe('a')
    s = advance(submit(s, wrong)) // missed again
    expect(currentItem(s)?.id).toBe('a')
    s = advance(submit(s, right))
    expect(s.status).toBe('done')
    expect(s.mistakes).toBe(2)
    expect(accuracy(s)).toBe(0.5) // only b was right first time
    expect(s.log.map((l) => l.correct)).toEqual([false, true, false, true])
  })

  it('refuses to advance an unanswered exercise or submit on a tip', () => {
    const s = startSession([mc('a')])
    expect(() => advance(s)).toThrow()
    expect(() => submit(startSession([tip]), right)).toThrow()
  })

  it('turn increments with every new item', () => {
    let s = startSession([tip, mc('a')])
    s = advance(s)
    expect(s.turn).toBe(1)
  })
})
