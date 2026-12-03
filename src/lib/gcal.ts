import { SESSIONS, type Session } from '../content/schedule'
import { toISODate } from './dates'
import { sessionLink, sessionSummary } from './ics'
import type { Settings } from './settings'

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined
const SCOPE = 'https://www.googleapis.com/auth/calendar.app.created'
const API = 'https://www.googleapis.com/calendar/v3'
const CALENDAR_NAME = 'Interview path'
const CONCURRENCY = 4
const MAX_ATTEMPTS = 5

interface TokenResponse {
  access_token?: string
  expires_in?: number
  error?: string
  error_description?: string
}

interface GoogleOAuth {
  initTokenClient(config: { client_id: string; scope: string; callback: (response: TokenResponse) => void }): {
    requestAccessToken(): void
  }
}

declare global {
  interface Window {
    google?: { accounts: { oauth2: GoogleOAuth } }
  }
}

export const googleCalendarConfigured = Boolean(CLIENT_ID)

let scriptLoading: Promise<void> | null = null

function loadGoogleScript(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve()
  scriptLoading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error('Could not load Google sign-in'))
    document.head.appendChild(script)
  })
  return scriptLoading
}

const TOKEN_MARGIN_MS = 60_000
let cachedToken: { value: string; expiresAt: number } | undefined

/** Loads Google's sign-in script ahead of a tap, so the sign-in pop-up still counts as opened by that tap. */
export function preloadGoogle() {
  if (CLIENT_ID) void loadGoogleScript().catch(() => undefined)
}

async function getAccessToken(): Promise<string> {
  if (!CLIENT_ID) throw new Error('Google Calendar is not configured')
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value
  await loadGoogleScript()
  return new Promise((resolve, reject) => {
    const client = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPE,
      callback: (response) => {
        if (!response.access_token) {
          reject(new Error(response.error_description ?? response.error ?? 'Google sign-in was cancelled'))
          return
        }
        cachedToken = { value: response.access_token, expiresAt: Date.now() + (response.expires_in ?? 3600) * 1000 - TOKEN_MARGIN_MS }
        resolve(response.access_token)
      },
    })
    client.requestAccessToken()
  })
}

async function isRetryable(response: Response): Promise<boolean> {
  if (response.status === 429 || response.status >= 500) return true
  if (response.status !== 403) return false
  return /rateLimitExceeded/.test(await response.clone().text())
}

async function call(token: string, method: string, path: string, body?: unknown): Promise<Response> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!(await isRetryable(response)) || attempt === MAX_ATTEMPTS) return response
    await new Promise((resolve) => setTimeout(resolve, 500 * 2 ** attempt))
  }
}

async function failure(response: Response, what: string): Promise<Error> {
  const text = await response.text()
  return new Error(`${what} failed (${response.status}): ${text.slice(0, 300)}`)
}

/** Google event ids allow only a-v and 0-9; the session id maps onto that alphabet. */
export function eventId(session: Session): string {
  const slot = { code: 'a', design: 'b', rotating: 'c', long: 'd' }[session.slot]
  return `ip${String(session.week).padStart(2, '0')}${slot}`
}

export interface EventInput {
  settings: Settings
  appUrl: string
  startOf: (session: Session) => Date
  isDone: (session: Session) => boolean
}

function eventBody(session: Session, input: EventInput, timeZone: string) {
  const { settings, appUrl } = input
  const done = input.isDone(session)
  const start = input.startOf(session)
  const end = new Date(start.getTime() + session.minutes * 60_000)
  const local = (d: Date) => `${toISODate(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`
  return {
    id: eventId(session),
    status: 'confirmed',
    summary: `${done ? 'Done: ' : ''}${sessionSummary(session)}`,
    description: `${session.note ? `${session.note}\n\n` : ''}Open: ${sessionLink(session, appUrl)}`,
    start: { dateTime: local(start), timeZone },
    end: { dateTime: local(end), timeZone },
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: settings.remindMinutes }] },
  }
}

async function ensureCalendar(token: string, calendarId: string | undefined, timeZone: string): Promise<string> {
  if (calendarId) {
    const found = await call(token, 'GET', `/calendars/${encodeURIComponent(calendarId)}`)
    if (found.ok) return calendarId
    if (found.status !== 404) throw await failure(found, 'Reading the calendar')
  }
  const created = await call(token, 'POST', '/calendars', { summary: CALENDAR_NAME, timeZone })
  if (!created.ok) throw await failure(created, 'Creating the calendar')
  return ((await created.json()) as { id: string }).id
}

async function upsertEvent(token: string, calendarId: string, body: ReturnType<typeof eventBody>) {
  const base = `/calendars/${encodeURIComponent(calendarId)}/events`
  const updated = await call(token, 'PUT', `${base}/${body.id}`, body)
  if (updated.ok) return
  if (updated.status !== 404) throw await failure(updated, `Updating "${body.summary}"`)
  const inserted = await call(token, 'POST', base, body)
  if (!inserted.ok) throw await failure(inserted, `Adding "${body.summary}"`)
}

function timeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

export async function syncGoogleCalendar(
  options: EventInput & { calendarId?: string; onProgress: (done: number, total: number) => void },
): Promise<string> {
  const zone = timeZone()
  const token = await getAccessToken()
  const calendarId = await ensureCalendar(token, options.calendarId, zone)
  const queue = [...SESSIONS]
  let finished = 0
  const worker = async () => {
    for (let session = queue.shift(); session; session = queue.shift()) {
      await upsertEvent(token, calendarId, eventBody(session, options, zone))
      options.onProgress(++finished, SESSIONS.length)
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker))
  return calendarId
}

/** Rewrites one session's event, for a session that moved or changed. */
export async function updateSessionEvent(session: Session, calendarId: string, input: EventInput) {
  const token = await getAccessToken()
  await upsertEvent(token, calendarId, eventBody(session, input, timeZone()))
}
