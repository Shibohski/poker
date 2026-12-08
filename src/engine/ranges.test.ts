import { describe, expect, it } from 'vitest'
import { parseCards } from './cards'
import { mulberry32 } from './rng'
import {
  ALL_HAND_CLASSES,
  comboCount,
  combosOf,
  formatRange,
  gridCell,
  handClassOf,
  parseRange,
  rangeCombos,
  rangeFraction,
} from './ranges'

const sorted = (s: Iterable<string>) => [...s].sort()

describe('hand classes', () => {
  it('there are 169 classes covering all 1,326 combos', () => {
    expect(ALL_HAND_CLASSES).toHaveLength(169)
    expect(new Set(ALL_HAND_CLASSES).size).toBe(169)
    expect(rangeCombos(ALL_HAND_CLASSES)).toBe(1326)
  })

  it('grid layout: pairs on the diagonal, suited above, offsuit below', () => {
    expect(gridCell(0, 0)).toBe('AA')
    expect(gridCell(0, 1)).toBe('AKs')
    expect(gridCell(1, 0)).toBe('AKo')
    expect(gridCell(12, 12)).toBe('22')
    expect(gridCell(11, 12)).toBe('32s')
  })

  it('classifies hole cards', () => {
    const [a, b] = parseCards('Kd As')
    expect(handClassOf(a, b)).toBe('AKo')
    expect(handClassOf(...(parseCards('7h 8h') as [number, number]))).toBe('87s')
    expect(handClassOf(...(parseCards('Tc Td') as [number, number]))).toBe('TT')
  })

  it('combo counts: 6 pairs, 4 suited, 12 offsuit', () => {
    expect(comboCount('QQ')).toBe(6)
    expect(comboCount('AKs')).toBe(4)
    expect(comboCount('AKo')).toBe(12)
    for (const hc of ['QQ', 'AKs', 'AKo', '72o']) {
      const combos = combosOf(hc)
      expect(combos).toHaveLength(comboCount(hc))
      for (const [x, y] of combos) expect(handClassOf(x, y)).toBe(hc)
    }
  })
})

describe('range notation', () => {
  it.each([
    ['TT+', ['TT', 'JJ', 'QQ', 'KK', 'AA']],
    ['AK', ['AKs', 'AKo']],
    ['A9s+', ['A9s', 'ATs', 'AJs', 'AQs', 'AKs']],
    ['KTo+', ['KTo', 'KJo', 'KQo']],
    ['99-66', ['99', '88', '77', '66']],
    ['A5s-A2s', ['A5s', 'A4s', 'A3s', 'A2s']],
    ['T9s-76s', ['T9s', '98s', '87s', '76s']],
    ['KA s', null], // invalid
  ])('parses %s', (text, expected) => {
    if (expected === null) expect(() => parseRange(text)).toThrow()
    else expect(sorted(parseRange(text))).toEqual(sorted(expected))
  })

  it('normalises reversed ranks and mixed separators', () => {
    expect(sorted(parseRange('KAs  QQ,JJ'))).toEqual(sorted(['AKs', 'QQ', 'JJ']))
  })

  it('formats compactly', () => {
    expect(formatRange(parseRange('22+, A2s+, KQo, T9s, 98s, 87s'))).toBe('22+, A2s+, KQo, T9s, 98s, 87s')
    expect(formatRange(parseRange('99-66, AQo, AJo'))).toBe('99-66, AQo-AJo')
    expect(formatRange(parseRange('KQs'))).toBe('KQs')
  })

  it('format → parse round-trips for random ranges', () => {
    const rng = mulberry32(8)
    for (let i = 0; i < 300; i++) {
      const range = new Set(ALL_HAND_CLASSES.filter(() => rng() < 0.3))
      expect(sorted(parseRange(formatRange(range)))).toEqual(sorted(range))
    }
  })

  it('reports range size', () => {
    expect(rangeFraction(parseRange('AA'))).toBeCloseTo(6 / 1326)
    expect(rangeCombos(parseRange('22+'))).toBe(78)
  })

  it('rejects malformed tokens', () => {
    expect(() => parseRange('AAs')).toThrow()
    expect(() => parseRange('AKx')).toThrow()
    expect(() => parseRange('AKs-AQo')).toThrow()
    expect(() => parseRange('AK-72')).toThrow()
  })
})
