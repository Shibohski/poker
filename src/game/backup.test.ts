import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'
import { newProgress, PROGRESS_VERSION } from './progress'

describe('backups', () => {
  it('round-trips a progress export', () => {
    const p = { ...newProgress(1), onboarded: true, xp: { total: 120, byDay: { '2026-06-01': 120 } } }
    const text = JSON.stringify({ app: 'felt', version: PROGRESS_VERSION, exportedAt: 'x', progress: p })
    expect(parseBackup(text)).toEqual(p)
  })

  it('rejects other files with a friendly message', () => {
    expect(() => parseBackup('{"hello":1}')).toThrow("isn't a Felt backup")
    expect(() => parseBackup(JSON.stringify({ app: 'felt', version: 99, progress: {} }))).toThrow('newer version')
    expect(() => parseBackup('not json')).toThrow(SyntaxError)
  })
})
