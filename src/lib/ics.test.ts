import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, foldLine } from './ics'
import { DEFAULT_SETTINGS } from './settings'

describe('ics', () => {
  const ics = buildIcs(DEFAULT_SETTINGS, 'https://example.com/app/', new Date('2026-12-03T00:00:00Z'))

  it('keeps every line within 75 octets', () => {
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('places the first session on Tuesday 8 December at 19:00', () => {
    expect(ics).toContain('DTSTART:20261208T190000')
    expect(ics).toContain('DTEND:20261208T194500')
  })

  it('escapes backslashes, semicolons, commas and line breaks', () => {
    expect(escapeText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne')
  })

  it('folds long lines with a leading space', () => {
    expect(foldLine('x'.repeat(100))).toBe(`${'x'.repeat(75)}\r\n ${'x'.repeat(25)}`)
  })
})
