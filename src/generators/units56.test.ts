import { describe, expect, it } from 'vitest'
import { LESSON_CONTENT } from '../content/lessons'
import { parseCards as c, rankOf, suitOf } from '../engine/cards'
import { mulberry32 } from '../engine/rng'
import { buildItems } from '../lesson/build'
import { bluffBreakeven, bluffOrGiveUp, breakevenQuiz, nutBlocker } from './bluffing'
import { boardTexture, classifyFlop, flopTexture, madeHandQuiz } from './postflop'

describe('unit 5 generators', () => {
  it('classifies flop textures', () => {
    expect(flopTexture(c('Ks 7d 2c'))).toBe('dry')
    expect(flopTexture(c('9h 8h 6c'))).toBe('wet')
    expect(flopTexture(c('5s 5d 2c'))).toBe('paired')
    expect(flopTexture(c('Ah 9h 3h'))).toBe('monotone')
    expect(flopTexture(c('Ks 7s 2c'))).toBeNull() // two-tone but unconnected: in between
    expect(flopTexture(c('As 4d 2c'))).toBeNull() // wheel-connected rainbow: in between
  })

  it('names hands on the flop', () => {
    const k = (h: string, b: string) => classifyFlop(c(h), c(b))
    expect(k('8s 8h', 'Kd 8c 3s')).toBe('set')
    expect(k('Ks 8d', 'Kd 8c 3s')).toBe('twoPair')
    expect(k('As Ac', 'Kd 8c 3s')).toBe('overpair')
    expect(k('Kh Qs', 'Kd 8c 4s')).toBe('topPair')
    expect(k('Ah 8h', 'Kd 8c 3s')).toBe('weakPair')
    expect(k('Ah 2h', 'Kh 9h 4c')).toBe('flushDraw')
    expect(k('Ah Js', 'Kd 7c 3s')).toBe('nothing')
    expect(k('9c 9d', 'Kd 8c 3s')).toBeNull() // underpair
    expect(k('Jh Th', 'Kd 9c 3s')).toBeNull() // straight draw
    expect(k('Kh Qh', 'Kd 9h 4h')).toBeNull() // pair + flush draw
  })

  it('generated questions agree with the classifiers', () => {
    const rng = mulberry32(21)
    for (let i = 0; i < 60; i++) {
      const t = boardTexture(rng)
      expect(flopTexture(t.board!)).not.toBeNull()
      const m = madeHandQuiz(rng)
      expect(classifyFlop(m.cards!, m.board!)).not.toBeNull()
      expect(new Set(m.options.map((o) => o.text)).size).toBe(4)
    }
  })
})

describe('unit 6 generators', () => {
  it('break-even maths', () => {
    expect(bluffBreakeven(10, 5)).toBeCloseTo(1 / 3)
    expect(bluffBreakeven(10, 10)).toBe(0.5)
    const rng = mulberry32(3)
    for (let i = 0; i < 40; i++) {
      const e = breakevenQuiz(rng)
      const [pot, bet] = [...e.prompt.matchAll(/(\d+)bb/g)].map((m) => Number(m[1]))
      expect(e.options[e.answer].text).toBe(`${Math.round((bet / (pot + bet)) * 100)}%`)
    }
  })

  it('bluff-or-give-up follows the fold rate', () => {
    const rng = mulberry32(4)
    for (let i = 0; i < 40; i++) {
      const e = bluffOrGiveUp(rng)
      const folds = Number(/about (\d+)%/.exec(e.prompt)![1])
      const [pot, bet] = [...e.prompt.matchAll(/(\d+)bb/g)].map((m) => Number(m[1]))
      expect(e.answer === 0).toBe(folds > (100 * bet) / (pot + bet))
    }
  })

  it('exactly one option holds the nut-flush card', () => {
    const rng = mulberry32(5)
    for (let i = 0; i < 60; i++) {
      const e = nutBlocker(rng)
      const counts = [0, 1, 2, 3].map((s) => e.board!.filter((x) => suitOf(x) === s).length)
      const suit = counts.indexOf(3)
      const unseen = [14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].find((r) => !e.board!.some((x) => suitOf(x) === suit && rankOf(x) === r))!
      const holds = e.options.map((o) => o.cards!.some((x) => suitOf(x) === suit && rankOf(x) === unseen))
      expect(holds.filter(Boolean)).toHaveLength(1)
      expect(holds[e.answer]).toBe(true)
      const all = [...e.board!, ...e.options.flatMap((o) => o.cards!)]
      expect(new Set(all).size).toBe(all.length)
    }
  })
})

describe('authored multiple choice', () => {
  it('right answers move around between lessons (options are shuffled per seed)', () => {
    const positions = new Set<number>()
    for (let seed = 1; seed <= 10; seed++) {
      const item = buildItems(LESSON_CONTENT.u5l3, seed).find((i) => i.id === 'u5-cbet-what')
      if (item?.kind === 'multipleChoice') {
        positions.add(item.answer)
        expect(item.options[item.answer].text).toBe('A continuation bet (c-bet)')
      }
    }
    expect(positions.size).toBeGreaterThan(1)
  })
})
