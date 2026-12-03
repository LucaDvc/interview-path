import { describe, expect, it } from 'vitest'
import { addDays, parseISODate, toISODate, weekNumber, weekdayIndex } from './dates'

describe('dates', () => {
  const start = parseISODate('2026-12-07')

  it('starts week 1 on the start date and week 2 seven days later', () => {
    expect(weekNumber(start, start)).toBe(1)
    expect(weekNumber(start, parseISODate('2026-12-13'))).toBe(1)
    expect(weekNumber(start, parseISODate('2026-12-14'))).toBe(2)
  })

  it('gives zero or less before the start', () => {
    expect(weekNumber(start, parseISODate('2026-12-03'))).toBe(0)
  })

  it('is not thrown off by a daylight saving change', () => {
    expect(weekNumber(start, parseISODate('2027-03-29'))).toBe(17)
  })

  it('counts Monday as weekday 0', () => {
    expect(weekdayIndex(start)).toBe(0)
  })

  it('round-trips ISO dates across a year end', () => {
    expect(toISODate(addDays(start, 28))).toBe('2027-01-04')
  })
})
