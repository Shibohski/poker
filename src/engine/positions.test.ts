import { describe, expect, it } from 'vitest'
import { actsBefore, isInPosition, orderAmong, POSITIONS, seatFromButton } from './positions'

describe('positions', () => {
  it('preflop: UTG first, big blind last', () => {
    expect(POSITIONS[0]).toBe('UTG')
    expect(actsBefore('UTG', 'BB', 'preflop')).toBe(true)
    expect(actsBefore('BB', 'SB', 'preflop')).toBe(false)
  })

  it('postflop: blinds first, button last', () => {
    expect(actsBefore('SB', 'BTN', 'flop')).toBe(true)
    expect(actsBefore('BTN', 'UTG', 'river')).toBe(false)
    expect(orderAmong(['BTN', 'BB', 'CO'], 'turn')).toEqual(['BB', 'CO', 'BTN'])
    expect(orderAmong(['BTN', 'BB', 'CO'], 'preflop')).toEqual(['CO', 'BTN', 'BB'])
  })

  it('the button is in position on everyone', () => {
    for (const p of POSITIONS) if (p !== 'BTN') expect(isInPosition('BTN', p)).toBe(true)
    expect(isInPosition('BB', 'CO')).toBe(false)
    expect(isInPosition('CO', 'BB')).toBe(true)
  })

  it('seats go clockwise from the button', () => {
    expect(POSITIONS.map(seatFromButton).sort()).toEqual([0, 1, 2, 3, 4, 5])
    expect(seatFromButton('SB')).toBe(1)
  })
})
