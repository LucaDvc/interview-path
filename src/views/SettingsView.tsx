import { useState } from 'react'
import { SESSIONS } from '../content/schedule'
import { googleCalendarConfigured, syncGoogleCalendar } from '../lib/gcal'
import { buildIcs } from '../lib/ics'
import type { Entry } from '../lib/merge'
import { currentTheme, setTheme, type ThemePreference } from '../lib/appearance'
import { WEEKDAYS, type Settings } from '../lib/settings'
import { GCAL_ID, SETTINGS_ID, getState, importEntries, progressOf, setEntry, useSettings, useStore } from '../lib/store'
import { sendSignInEmail, signOut, syncNow, useSyncInfo, verifyCode } from '../lib/sync'

function appUrl(): string {
  return window.location.origin + window.location.pathname
}

function download(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

function ScheduleSettings() {
  const settings = useSettings()
  const update = (patch: Partial<Settings>) => setEntry(SETTINGS_ID, { ...settings, ...patch })
  const dayField = (label: string, key: 'codeDay' | 'designDay' | 'rotatingDay', timeKey: 'codeTime' | 'designTime' | 'rotatingTime') => (
    <div className="day-row">
      <span className="field-label">{label}</span>
      <select value={settings[key]} onChange={(e) => update({ [key]: Number(e.target.value) })}>
        {WEEKDAYS.map((day, index) => (
          <option key={day} value={index}>
            {day}
          </option>
        ))}
      </select>
      <input type="time" value={settings[timeKey]} onChange={(e) => update({ [timeKey]: e.target.value })} />
    </div>
  )
  return (
    <section className="panel">
      <h2>Schedule</h2>
      <div className="field-row">
        <span className="field-label">Week 1 starts</span>
        <input type="date" value={settings.startDate} onChange={(e) => e.target.value && update({ startDate: e.target.value })} />
      </div>
      {dayField('Hand coding', 'codeDay', 'codeTime')}
      {dayField('Design drill', 'designDay', 'designTime')}
      {dayField('Rotating slot', 'rotatingDay', 'rotatingTime')}
      <div className="field-row">
        <span className="field-label">Remind me</span>
        <select value={settings.remindMinutes} onChange={(e) => update({ remindMinutes: Number(e.target.value) })}>
          {[0, 5, 10, 15, 30, 60, 120].map((m) => (
            <option key={m} value={m}>
              {m === 0 ? 'at the start' : `${m} min before`}
            </option>
          ))}
        </select>
      </div>
      <p className="muted small">After changing days or times, update Google Calendar again.</p>
    </section>
  )
}

function CalendarSettings() {
  const settings = useSettings()
  const store = useStore()
  const calendarId = (store.entries[GCAL_ID]?.data as { calendarId?: string; updatedAt?: string } | undefined) ?? {}
  const [state, setState] = useState<{ busy: boolean; message?: string }>({ busy: false })

  const runGoogle = async () => {
    setState({ busy: true, message: 'Connecting to Google…' })
    try {
      const id = await syncGoogleCalendar({
        settings,
        appUrl: appUrl(),
        calendarId: calendarId.calendarId,
        isDone: (session) => progressOf(getState(), session.id).done,
        onProgress: (done, total) => setState({ busy: true, message: `Updating events: ${done} of ${total}` }),
      })
      setEntry(GCAL_ID, { calendarId: id, updatedAt: new Date().toISOString() })
      setState({ busy: false, message: `Done: ${SESSIONS.length} sessions are in your "Interview path" calendar.` })
    } catch (error) {
      setState({ busy: false, message: errorText(error) })
    }
  }

  return (
    <section className="panel">
      <h2>Reminders</h2>
      {googleCalendarConfigured ? (
        <>
          <p className="small">
            Puts every session in a separate "Interview path" Google calendar, with a phone notification before each one. Run it again after changing your schedule.
          </p>
          <button type="button" className="primary wide" disabled={state.busy} onClick={runGoogle}>
            {calendarId.calendarId ? 'Update Google Calendar' : 'Connect Google Calendar'}
          </button>
          {calendarId.updatedAt && !state.message && (
            <p className="muted small">Last updated {new Date(calendarId.updatedAt).toLocaleString()}.</p>
          )}
        </>
      ) : (
        <p className="muted small">Google Calendar is not set up for this app yet. See SETUP.md in the repository.</p>
      )}
      {state.message && <p className="small">{state.message}</p>}
      <button type="button" className="link-button" onClick={() => download('interview-path.ics', buildIcs(settings, appUrl()), 'text/calendar')}>
        Or download a calendar file (.ics)
      </button>
    </section>
  )
}

function SyncSettings() {
  const info = useSyncInfo()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [message, setMessage] = useState<string>()

  if (info.status === 'not-configured') {
    return (
      <section className="panel">
        <h2>Sync</h2>
        <p className="muted small">Sync is not set up, so progress stays on this device. See SETUP.md in the repository.</p>
      </section>
    )
  }

  if (info.status === 'signed-out') {
    return (
      <section className="panel">
        <h2>Sync</h2>
        <p className="small">Sign in to keep your progress and notes in sync across your phone and computers.</p>
        <input type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <button
          type="button"
          className="primary wide"
          disabled={!email}
          onClick={async () => {
            try {
              await sendSignInEmail(email)
              setSent(true)
              setMessage('Check your email. Open the link on this device, or type the code below if the email has one.')
            } catch (error) {
              setMessage(errorText(error))
            }
          }}
        >
          Email me a sign-in link
        </button>
        {sent && (
          <div className="field-row">
            <input inputMode="numeric" placeholder="Code from the email" value={code} onChange={(e) => setCode(e.target.value.trim())} />
            <button
              type="button"
              className="secondary"
              disabled={!code}
              onClick={async () => {
                try {
                  await verifyCode(email, code)
                  setMessage('Signed in.')
                } catch (error) {
                  setMessage(errorText(error))
                }
              }}
            >
              Verify
            </button>
          </div>
        )}
        {message && <p className="small">{message}</p>}
      </section>
    )
  }

  const statusText: Record<string, string> = {
    syncing: 'Syncing…',
    synced: `In sync${info.lastSync ? `, ${new Date(info.lastSync).toLocaleTimeString()}` : ''}`,
    offline: 'Offline: changes are saved here and sync when you are back online.',
    error: `Sync failed: ${info.error ?? 'unknown error'}`,
  }
  return (
    <section className="panel">
      <h2>Sync</h2>
      <p className="small">
        Signed in as {info.email}. {statusText[info.status]}
      </p>
      <div className="button-row">
        <button type="button" className="secondary" onClick={() => void syncNow()}>
          Sync now
        </button>
        <button type="button" className="secondary" onClick={() => void signOut()}>
          Sign out
        </button>
      </div>
    </section>
  )
}

function BackupSettings() {
  const [message, setMessage] = useState<string>()
  return (
    <section className="panel">
      <h2>Backup</h2>
      <div className="button-row">
        <button type="button" className="secondary" onClick={() => download('interview-path-backup.json', JSON.stringify(getState().entries, null, 2), 'application/json')}>
          Export progress
        </button>
        <label className="secondary file-button">
          Import progress
          <input
            type="file"
            accept="application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                importEntries(JSON.parse(await file.text()) as Record<string, Entry>)
                setMessage('Imported.')
              } catch (error) {
                setMessage(`Could not import: ${errorText(error)}`)
              }
            }}
          />
        </label>
      </div>
      {message && <p className="small">{message}</p>}
    </section>
  )
}

function AppearanceSettings() {
  const [theme, setThemeState] = useState<ThemePreference>(currentTheme)
  return (
    <section className="panel">
      <h2>Appearance</h2>
      <div className="field-row">
        <label className="field-label" htmlFor="theme">
          Mode
        </label>
        <select
          id="theme"
          value={theme}
          onChange={(e) => {
            const next = e.target.value as ThemePreference
            setTheme(next)
            setThemeState(next)
          }}
        >
          <option value="system">Same as device</option>
          <option value="dark">Dark</option>
          <option value="light">Light</option>
        </select>
      </div>
    </section>
  )
}

export function SettingsView() {
  return (
    <div className="view">
      <AppearanceSettings />
      <ScheduleSettings />
      <CalendarSettings />
      <SyncSettings />
      <BackupSettings />
      <section className="panel">
        <h2>Install on your phone</h2>
        <p className="small">On Android, open this page in Chrome, tap the menu and choose "Install app" or "Add to home screen". It then opens full screen and works offline.</p>
      </section>
    </div>
  )
}
