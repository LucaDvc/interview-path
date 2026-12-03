import { describe, expect, it } from 'vitest'
import { SESSIONS_BY_ID } from '../content/schedule'
import { toISODate } from './dates'
import { plannedWeek, sameDayNextWeek, startTime } from './plan'
import { DEFAULT_SETTINGS } from './settings'

describe('planned dates', () => {
  const code = SESSIONS_BY_ID['w01-code']

  it('uses the schedule when the session was not moved', () => {
    expect(startTime(code, DEFAULT_SETTINGS).toString()).toBe(new Date(2026, 11, 8, 19, 0).toString())
    expect(plannedWeek(code, DEFAULT_SETTINGS)).toBe(1)
  })

  it('uses the new day and the path week it falls in once moved', () => {
    expect(toISODate(startTime(code, DEFAULT_SETTINGS, '2026-12-15'))).toBe('2026-12-15')
    expect(plannedWeek(code, DEFAULT_SETTINGS, '2026-12-15')).toBe(2)
  })

  it('moves a week on from the planned day', () => {
    expect(sameDayNextWeek(code, DEFAULT_SETTINGS)).toBe('2026-12-15')
    expect(sameDayNextWeek(code, DEFAULT_SETTINGS, '2026-12-16')).toBe('2026-12-23')
  })
})
