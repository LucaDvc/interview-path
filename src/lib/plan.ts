import { sessionDate, slotTime, type Session } from '../content/schedule'
import { addDays, parseISODate, toISODate, weekNumber } from './dates'
import type { Settings } from './settings'

/** The day a session is planned for: the day it was moved to, or its place in the schedule. */
export function plannedDate(session: Session, settings: Settings, movedTo?: string): Date {
  return movedTo ? parseISODate(movedTo) : sessionDate(session, settings)
}

/** The path week the planned day falls in. */
export function plannedWeek(session: Session, settings: Settings, movedTo?: string): number {
  return movedTo ? weekNumber(parseISODate(settings.startDate), parseISODate(movedTo)) : session.week
}

export function startTime(session: Session, settings: Settings, movedTo?: string): Date {
  const [h, m] = slotTime(session.slot, settings).split(':').map(Number)
  const start = plannedDate(session, settings, movedTo)
  start.setHours(h, m, 0, 0)
  return start
}

export function tomorrow(today: Date): string {
  return toISODate(addDays(today, 1))
}

export function sameDayNextWeek(session: Session, settings: Settings, movedTo?: string): string {
  return toISODate(addDays(plannedDate(session, settings, movedTo), 7))
}
