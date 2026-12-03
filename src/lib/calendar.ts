import type { Session } from '../content/schedule'
import { googleCalendarConfigured, updateSessionEvent, type EventInput } from './gcal'
import type { StoreState } from './merge'
import { startTime } from './plan'
import { GCAL_ID, dataOf, getState, progressOf, settingsOf } from './store'

export function appUrl(): string {
  return window.location.origin + window.location.pathname
}

export function calendarInput(store: StoreState): EventInput {
  const settings = settingsOf(store)
  return {
    settings,
    appUrl: appUrl(),
    startOf: (session) => startTime(session, settings, progressOf(store, session.id).movedTo),
    isDone: (session) => progressOf(store, session.id).done,
  }
}

export function connectedCalendarId(store: StoreState): string | undefined {
  return googleCalendarConfigured ? dataOf<{ calendarId: string }>(store, GCAL_ID).calendarId : undefined
}

/** Brings the session's Google Calendar event in line with the app, when a calendar is connected. Returns whether it did. */
export async function refreshEvent(session: Session): Promise<boolean> {
  const store = getState()
  const calendarId = connectedCalendarId(store)
  if (!calendarId) return false
  await updateSessionEvent(session, calendarId, calendarInput(store))
  return true
}
