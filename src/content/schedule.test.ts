import { describe, expect, it } from 'vitest'
import { ITEMS } from './library'
import { CORE_WEEKS, LAST_WEEK, SESSIONS, sessionDate, sessionsInWeek } from './schedule'
import { DEFAULT_SETTINGS } from '../lib/settings'
import { toISODate } from '../lib/dates'

describe('schedule', () => {
  it('has sessions in every week up to the last', () => {
    for (let week = 1; week <= LAST_WEEK; week++) expect(sessionsInWeek(week).length).toBeGreaterThan(0)
  })

  it('has three sessions in each ordinary core week and one in long-session weeks', () => {
    for (let week = 1; week <= CORE_WEEKS; week++) {
      expect(sessionsInWeek(week).length).toBe([20, 24, 26].includes(week) ? 1 : 3)
    }
  })

  it('only references items that exist', () => {
    for (const session of SESSIONS) for (const ref of session.refs) expect(ITEMS[ref], `${session.id} -> ${ref}`).toBeDefined()
  })

  it('uses every coding exercise, pattern, design prompt and core topic at least once', () => {
    const used = new Set(SESSIONS.flatMap((s) => s.refs))
    const expected = Object.keys(ITEMS).filter((code) => /^(L\d|P\d|D\d|T3-|T5-|S\d)/.test(code))
    expect(expected.filter((code) => !used.has(code))).toEqual([])
  })

  it('places sessions on the chosen weekdays', () => {
    const week1 = sessionsInWeek(1)
    expect(week1.map((s) => toISODate(sessionDate(s, DEFAULT_SETTINGS)))).toEqual(['2026-12-08', '2026-12-10', '2026-12-12'])
  })

  it('places sessions correctly when the start date is not a Monday', () => {
    const settings = { ...DEFAULT_SETTINGS, startDate: '2026-12-09' }
    const code = sessionsInWeek(1).find((s) => s.slot === 'code')!
    expect(toISODate(sessionDate(code, settings))).toBe('2026-12-15')
  })

  it('has unique ids', () => {
    expect(new Set(SESSIONS.map((s) => s.id)).size).toBe(SESSIONS.length)
  })
})
