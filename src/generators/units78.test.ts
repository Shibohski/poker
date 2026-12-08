import { describe, expect, it } from 'vitest'
import { mulberry32 } from '../engine/rng'
import { BUY_INS_NEEDED, buyIn, buyInCount, highestStake, STAKES, stakeForRoll } from './bankroll'
import { adjustmentQuiz, playerTypeQuiz, statsFor, TYPE_TEXT, typeFromStats, type PlayerType } from './reads'

describe('unit 7 generators', () => {
  it('stat bands never overlap', () => {
    const rng = mulberry32(1)
    for (const t of ['rock', 'tag', 'station', 'maniac'] as PlayerType[]) {
      for (let i = 0; i < 200; i++) {
        const { vpip, pfr } = statsFor(t, rng)
        expect(typeFromStats(vpip, pfr)).toBe(t)
      }
    }
  })

  it('quiz answers match the stats', () => {
    const rng = mulberry32(2)
    for (let i = 0; i < 50; i++) {
      const e = playerTypeQuiz(rng)
      const [vpip, pfr] = [...e.prompt.matchAll(/(\d+)%/g)].map((m) => Number(m[1]))
      expect(e.options[e.answer].text).toBe(TYPE_TEXT[typeFromStats(vpip, pfr)!])
      expect(adjustmentQuiz(rng).options).toHaveLength(4)
    }
  })
})

describe('unit 8 generators', () => {
  it('buy-in counts are exact', () => {
    const rng = mulberry32(3)
    for (let i = 0; i < 50; i++) {
      const e = buyInCount(rng)
      const [roll, cost] = [...e.prompt.matchAll(/([\d,]+) chips|buy-in is ([\d,]+)/g)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, '')))
      expect(Number(e.options[e.answer].text)).toBe(roll / cost)
    }
  })

  it('the stake answer is the highest one the roll covers with 20 buy-ins', () => {
    expect(highestStake(4000)).toBe(0) // 1/2 needs 4,000
    expect(highestStake(9999)).toBe(0)
    expect(highestStake(10000)).toBe(1) // 2/5 needs 10,000
    const rng = mulberry32(4)
    for (let i = 0; i < 50; i++) {
      const e = stakeForRoll(rng)
      const roll = Number(/is ([\d,]+) chips/.exec(e.prompt)![1].replace(/,/g, ''))
      const [, big] = e.options[e.answer].text!.split('/').map(Number)
      expect(roll).toBeGreaterThanOrEqual(BUY_INS_NEEDED * buyIn(big))
      const next = STAKES[STAKES.findIndex(([, b]) => b === big) + 1]
      expect(roll).toBeLessThan(BUY_INS_NEEDED * buyIn(next[1]))
    }
  })
})
