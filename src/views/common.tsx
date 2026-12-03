import { useMemo, useRef, useState, type ReactNode } from 'react'
import { SLOT_LABEL, type Session } from '../content/schedule'
import { formatDay } from '../lib/dates'
import { renderMarkdown } from '../lib/markdown'
import { plannedDate } from '../lib/plan'
import { RATING_LABEL } from '../lib/ratings'
import { progressOf, updateProgress, useSettings, useStore, type Rating } from '../lib/store'

export function Markdown({ source }: { source: string }) {
  const html = useMemo(() => renderMarkdown(source), [source])
  return <div className="markdown" dangerouslySetInnerHTML={{ __html: html }} />
}

export function DoneToggle({ id, label }: { id: string; label: string }) {
  const store = useStore()
  const progress = progressOf(store, id)
  const toggle = () => updateProgress(id, { done: !progress.done, doneAt: progress.done ? undefined : new Date().toISOString() })
  return (
    <button
      type="button"
      className={`node ${progress.done ? 'checked' : ''}`}
      aria-pressed={progress.done}
      aria-label={progress.done ? `Mark ${label} as not done` : `Mark ${label} as done`}
      onClick={toggle}
    >
      <span className="node-box" />
    </button>
  )
}

export function SessionCard({ session, showWeek = false, action }: { session: Session; showWeek?: boolean; action?: ReactNode }) {
  const settings = useSettings()
  const store = useStore()
  const progress = progressOf(store, session.id)
  const date = formatDay(plannedDate(session, settings, progress.movedTo))
  return (
    <div className={`session slot-${session.slot} ${progress.done ? 'is-done' : ''}`}>
      <DoneToggle id={session.id} label={session.title} />
      <a className="session-link" href={`#/session/${session.id}`}>
        <span className="session-title">{session.title}</span>
        <span className="session-meta">
          <span className="chip slot-chip">{SLOT_LABEL[session.slot]}</span>
          {progress.movedTo && <span className="chip chip-muted">Moved</span>}
          <span className="mono dim">
            {showWeek ? `W${session.week} · ` : ''}
            {date} · {session.minutes}m
          </span>
        </span>
      </a>
      {action}
    </div>
  )
}

const SAVE_DELAY_MS = 800

/** A text box that saves as you type, after a short pause, and when you leave it. */
export function SavedTextArea({
  id,
  label,
  value,
  onSave,
  rows = 4,
  placeholder,
}: {
  id: string
  label: string
  value: string
  onSave: (value: string) => void
  rows?: number
  placeholder?: string
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const save = (next: string) => {
    clearTimeout(timer.current)
    onSave(next)
    setDraft(null)
  }
  return (
    <div className="saved-field">
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        placeholder={placeholder}
        value={draft ?? value}
        onChange={(e) => {
          const next = e.target.value
          setDraft(next)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => save(next), SAVE_DELAY_MS)
        }}
        onBlur={() => draft !== null && save(draft)}
      />
    </div>
  )
}

const RATING_CLASS: Record<Rating, string> = { 1: 'rate-shaky', 2: 'rate-ok', 3: 'rate-solid' }

export function RatingPicker({ value, onPick, prompt = 'How did it go?' }: { value?: Rating; onPick: (rating: Rating) => void; prompt?: string }) {
  return (
    <div className="rating">
      <span className="label">{prompt}</span>
      <div className="rating-row">
        {([1, 2, 3] as Rating[]).map((rating) => (
          <button key={rating} type="button" className={`rate ${RATING_CLASS[rating]}`} aria-pressed={value === rating} onClick={() => onPick(rating)}>
            {RATING_LABEL[rating]}
          </button>
        ))}
      </div>
    </div>
  )
}
