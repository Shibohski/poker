import { describe, expect, it } from 'vitest'
import { parseCards } from './cards'
import { compareHands, showdown } from './compare'

const c = parseCards

describe('showdown', () => {
  it('finds the single winner', () => {
    const r = showdown(c('8h 7d 2c 9s 4h'), [c('Ah Kd'), c('Qs Qc')])
    expect(r.winners).toEqual([1])
    expect(r.results[1].label).toBe('Pair of Queens')
  })

  it('splits when the board plays', () => {
    const r = showdown(c('Ah Kd Qc Js Td'), [c('2c 3d'), c('4h 5s')])
    expect(r.winners).toEqual([0, 1])
  })

  it('kicker decides a shared top pair', () => {
    const r = showdown(c('Ah 8d 5c 3s 2d'), [c('Ac Kc'), c('As Qs')])
    expect(r.winners).toEqual([0])
  })

  it('three-way with a split among two', () => {
    const r = showdown(c('Kh Kd 7c 7s 2d'), [c('Ac 3c'), c('Ad 4d'), c('Qh Jh')])
    expect(r.winners).toEqual([0, 1])
  })

  it('rejects duplicate cards', () => {
    expect(() => showdown(c('Ah Kd Qc'), [c('Ah 2d'), c('3c 4c')])).toThrow(/Duplicate/)
  })
})

describe('compareHands', () => {
  it('returns 1 / 0 / -1', () => {
    expect(compareHands(c('As Ad 2c 3d 4h'), c('Ks Kd 2h 3c 4d'))).toBe(1)
    expect(compareHands(c('Ks Kd 2h 3c 4d'), c('As Ad 2c 3d 4h'))).toBe(-1)
    expect(compareHands(c('As Kd 9c 7d 4h'), c('Ac Kh 9d 7s 4c'))).toBe(0)
  })
})
