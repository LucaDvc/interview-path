import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, foldLine } from './ics'
import { startTime } from './plan'
import { DEFAULT_SETTINGS } from './settings'

describe('ics', () => {
  const moved: Record<string, string> = { 'w01-design': '2026-12-11' }
  const ics = buildIcs(DEFAULT_SETTINGS, 'https://example.com/app/', (s) => startTime(s, DEFAULT_SETTINGS, moved[s.id]), new Date('2026-12-03T00:00:00Z'))

  it('keeps every line within 75 octets', () => {
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('places the first session on Tuesday 8 December at 19:00', () => {
    expect(ics).toContain('DTSTART:20261208T190000')
    expect(ics).toContain('DTEND:20261208T194500')
  })

  it('puts a moved session on its new day at the slot time', () => {
    expect(ics).toContain('DTSTART:20261211T190000')
    expect(ics).not.toContain('DTSTART:20261210T190000')
  })

  it('escapes backslashes, semicolons, commas and line breaks', () => {
    expect(escapeText('a\\b;c,d\ne')).toBe('a\\\\b\\;c\\,d\\ne')
  })

  it('folds long lines with a leading space', () => {
    expect(foldLine('x'.repeat(100))).toBe(`${'x'.repeat(75)}\r\n ${'x'.repeat(25)}`)
  })
})
