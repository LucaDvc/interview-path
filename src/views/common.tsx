import { useMemo } from 'react'
import { SLOT_LABEL, sessionDate, type Session } from '../content/schedule'
import { formatDay } from '../lib/dates'
import { renderMarkdown } from '../lib/markdown'
import { progressOf, setProgress, useSettings, useStore } from '../lib/store'

export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => renderMarkdown(source), [source])
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
}

export function DoneToggle({ id, label }: { id: string; label: string }) {
  const store = useStore()
  const progress = progressOf(store, id)
  const toggle = () =>
    setProgress(id, { ...progress, done: !progress.done, doneAt: progress.done ? undefined : new Date().toISOString() })
  return (
    <button
      type="button"
      className={`check ${progress.done ? 'checked' : ''}`}
      aria-pressed={progress.done}
      aria-label={progress.done ? `Mark ${label} as not done` : `Mark ${label} as done`}
      onClick={toggle}
    >
      {progress.done ? '✓' : ''}
    </button>
  )
}

export function SessionCard({ session, showWeek = false }: { session: Session; showWeek?: boolean }) {
  const settings = useSettings()
  const store = useStore()
  const done = progressOf(store, session.id).done
  const date = formatDay(sessionDate(session, settings))
  return (
    <div className={`session-card slot-${session.slot} ${done ? 'is-done' : ''}`}>
      <DoneToggle id={session.id} label={session.title} />
      <a className="session-link" href={`#/session/${session.id}`}>
        <span className="session-meta">
          {showWeek ? `Week ${session.week} · ` : ''}
          {SLOT_LABEL[session.slot]} · {date} · {session.minutes} min
        </span>
        <span className="session-title">{session.title}</span>
      </a>
    </div>
  )
}

export function ProgressBar({ value, total }: { value: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((value / total) * 100)
  return (
    <div className="progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
      <div className="progress-fill" style={{ width: `${percent}%` }} />
    </div>
  )
}

