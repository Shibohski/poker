import { describe, expect, it } from 'vitest'
import { parseCards } from './cards'
import { calculateEquity } from './equity'
import { mulberry32 } from './rng'

const c = parseCards

describe('equity: exact enumeration', () => {
  it('turn: AK with a royal/flush/straight draw vs a set has exactly 10 outs of 44', () => {
    // Outs: 7 spades that don't pair the board (Ts…4s) + Th Td Tc for broadway. 3s/2s fill up the set.
    const r = calculateEquity([c('As Ks'), c('Qh Qd')], c('Qs Js 2c 3h'))
    expect(r.exact).toBe(true)
    expect(r.samples).toBe(44)
    expect(r.players[0].win).toBeCloseTo(10 / 44, 10)
    expect(r.players[1].win).toBeCloseTo(34 / 44, 10)
  })

  it('river: one runout, winner takes it all', () => {
    const r = calculateEquity([c('Ah Kh'), c('2c 2d')], c('2s 7h 9h Th Jd'))
    expect(r.samples).toBe(1)
    expect(r.players.map((p) => p.equity)).toEqual([1, 0])
  })

  it('flop: enumerates all 990 turn+river runouts heads-up', () => {
    const r = calculateEquity([c('Ah Kh'), c('Qs Qc')], c('2h 7h 9c'))
    expect(r.exact).toBe(true)
    expect(r.samples).toBe(990)
    expect(r.players[0].equity + r.players[1].equity).toBeCloseTo(1, 10)
  })

  it('board-plays split counts as a tie for both', () => {
    const r = calculateEquity([c('2c 3d'), c('2h 3s')], c('Ah Kd Qc Js Td'))
    expect(r.players[0]).toEqual({ win: 0, tie: 1, equity: 0.5 })
  })
})

describe('equity: preflop Monte Carlo', () => {
  it('AA vs KK ≈ 82%', () => {
    const r = calculateEquity([c('Ah As'), c('Kd Kc')], [], { iterations: 20_000 })
    expect(r.exact).toBe(false)
    expect(r.players[0].equity).toBeGreaterThan(0.8)
    expect(r.players[0].equity).toBeLessThan(0.84)
  })

  it('AKs vs QQ ≈ 46% (a classic coin flip)', () => {
    const r = calculateEquity([c('As Ks'), c('Qh Qd')], [], { iterations: 20_000 })
    expect(r.players[0].equity).toBeGreaterThan(0.44)
    expect(r.players[0].equity).toBeLessThan(0.48)
  })

  it('Monte Carlo agrees with full enumeration within 1.5%', () => {
    const hands = [c('Jh Th'), c('Ac 7d')]
    const exact = calculateEquity(hands, [], { exactLimit: Infinity })
    const mc = calculateEquity(hands, [], { iterations: 20_000, rng: mulberry32(11) })
    expect(exact.samples).toBe(1_712_304)
    expect(Math.abs(exact.players[0].equity - mc.players[0].equity)).toBeLessThan(0.015)
  }, 30_000)

  it('three-way equities sum to 1', () => {
    const r = calculateEquity([c('Ah Ad'), c('Kh Kd'), c('7s 8s')], [], { iterations: 5_000 })
    const sum = r.players.reduce((s, p) => s + p.equity, 0)
    expect(sum).toBeCloseTo(1, 10)
  })

  it('is reproducible for a given seed', () => {
    const run = () => calculateEquity([c('9h 9d'), c('As Qs')], [], { iterations: 2_000, rng: mulberry32(1) })
    expect(run()).toEqual(run())
  })
})

describe('equity: validation', () => {
  it('rejects bad input', () => {
    expect(() => calculateEquity([c('Ah Ad')])).toThrow()
    expect(() => calculateEquity([c('Ah Ad'), c('Ah Kd')])).toThrow(/Duplicate/)
    expect(() => calculateEquity([c('Ah Ad'), c('Kh Kd')], c('2c 3c'))).toThrow(/Board/)
    expect(() => calculateEquity([c('Ah'), c('Kh Kd')])).toThrow()
  })
})
