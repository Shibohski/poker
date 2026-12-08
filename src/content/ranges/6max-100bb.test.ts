import { describe, expect, it } from 'vitest'
import { ALL_HAND_CLASSES } from '../../engine/ranges'
import { FACING_SPOTS, openPercent, RFI } from './6max-100bb'

const subset = (a: Set<string>, b: Set<string>) => [...a].filter((x) => !b.has(x))

describe('baseline 6-max charts', () => {
  it('opening ranges widen as position improves: UTG ⊂ HJ ⊂ CO ⊂ BTN', () => {
    expect(subset(RFI.UTG, RFI.HJ)).toEqual([])
    expect(subset(RFI.HJ, RFI.CO)).toEqual([])
    expect(subset(RFI.CO, RFI.BTN)).toEqual([])
  })

  it('the small blind opens tighter than the button and wider than the cutoff', () => {
    expect(subset(RFI.SB, RFI.BTN)).toEqual([])
    expect(subset(RFI.CO, RFI.SB).length).toBeLessThanOrEqual(3)
  })

  it('open sizes look like real charts', () => {
    expect(openPercent('UTG')).toBeGreaterThanOrEqual(13)
    expect(openPercent('UTG')).toBeLessThanOrEqual(19)
    expect(openPercent('BTN')).toBeGreaterThanOrEqual(40)
    expect(openPercent('BTN')).toBeLessThanOrEqual(52)
    expect(openPercent('HJ')).toBeGreaterThan(openPercent('UTG'))
    expect(openPercent('CO')).toBeGreaterThan(openPercent('HJ'))
  })

  it('premiums are always played and trash is always folded', () => {
    for (const p of Object.values(RFI)) {
      for (const hc of ['AA', 'KK', 'QQ', 'AKs', 'AKo']) expect(p.has(hc)).toBe(true)
      for (const hc of ['72o', '32o', '83o']) expect(p.has(hc)).toBe(false)
    }
  })

  describe.each(FACING_SPOTS)('$id', (s) => {
    it('3-bet and call ranges do not overlap', () => {
      expect([...s.threeBet].filter((h) => s.call.has(h))).toEqual([])
    })
    it('AA and KK always 3-bet; 72o always folds', () => {
      expect(s.threeBet.has('AA') && s.threeBet.has('KK')).toBe(true)
      expect(s.threeBet.has('72o') || s.call.has('72o')).toBe(false)
    })
    it('only uses real hand classes', () => {
      for (const h of [...s.threeBet, ...s.call]) expect(ALL_HAND_CLASSES).toContain(h)
    })
  })

  it('defending wider in better spots: BB vs BTN continues more than CO vs UTG', () => {
    const cont = (id: string) => {
      const s = FACING_SPOTS.find((x) => x.id === id)!
      return s.threeBet.size + s.call.size
    }
    expect(cont('BB-vs-BTN')).toBeGreaterThan(cont('BTN-vs-CO'))
    expect(cont('BTN-vs-CO')).toBeGreaterThan(cont('CO-vs-UTG'))
  })
})
