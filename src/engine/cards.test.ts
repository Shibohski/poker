import { describe, expect, it } from 'vitest'
import { cardName, cardToString, fullDeck, parseCard, parseCards, rankOf, remainingDeck, suitOf } from './cards'

describe('cards', () => {
  it('round-trips all 52 cards through strings', () => {
    const deck = fullDeck()
    expect(deck).toHaveLength(52)
    for (const c of deck) expect(parseCard(cardToString(c))).toBe(c)
  })

  it('encodes rank and suit', () => {
    const as = parseCard('As')
    expect(rankOf(as)).toBe(14)
    expect(suitOf(as)).toBe(0)
    expect(rankOf(parseCard('2c'))).toBe(2)
    expect(cardName(parseCard('Td'))).toBe('Ten of diamonds')
  })

  it('parses lists in several formats', () => {
    const expected = ['As', 'Kd', 'Th']
    expect(parseCards('As Kd Th').map(cardToString)).toEqual(expected)
    expect(parseCards('As,Kd, Th').map(cardToString)).toEqual(expected)
    expect(parseCards('AsKdTh').map(cardToString)).toEqual(expected)
    expect(parseCards('as kD 10h').map(cardToString)).toEqual(expected)
    expect(parseCards('')).toEqual([])
  })

  it('rejects invalid and duplicate cards', () => {
    expect(() => parseCard('1s')).toThrow()
    expect(() => parseCard('Ax')).toThrow()
    expect(() => parseCards('As Kd X')).toThrow()
    expect(() => parseCards('As As')).toThrow(/Duplicate/)
  })

  it('builds the remaining deck', () => {
    const rest = remainingDeck(parseCards('As Kd'))
    expect(rest).toHaveLength(50)
    expect(rest).not.toContain(parseCard('As'))
  })
})
