import { useRef, useState } from 'react'
import { ITEMS, itemLabel } from '../content/library'
import { SESSIONS_BY_ID, SLOT_LABEL, sessionDate } from '../content/schedule'
import { formatDay } from '../lib/dates'
import { getState, progressOf, setProgress, useSettings, useStore } from '../lib/store'
import { Markdown } from './common'

const SAVE_DELAY_MS = 800

function NotesField({ id }: { id: string }) {
  const store = useStore()
  const saved = progressOf(store, id).note
  const [draft, setDraft] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  const save = (value: string) => {
    clearTimeout(timer.current)
    const current = progressOf(getState(), id)
    if (value !== current.note) setProgress(id, { ...current, note: value })
    setDraft(null)
  }

  return (
    <section className="panel">
      <label className="label" htmlFor="note">
        Notes: what went wrong, what to remember
      </label>
      <textarea
        id="note"
        rows={5}
        value={draft ?? saved}
        onChange={(e) => {
          const value = e.target.value
          setDraft(value)
          clearTimeout(timer.current)
          timer.current = setTimeout(() => save(value), SAVE_DELAY_MS)
        }}
        onBlur={() => draft !== null && save(draft)}
      />
    </section>
  )
}

export function SessionView({ id }: { id: string }) {
  const session = SESSIONS_BY_ID[id]
  const settings = useSettings()
  const store = useStore()
  const progress = progressOf(store, id)

  if (!session) return <div className="view">Session not found.</div>

  const toggleDone = () =>
    setProgress(id, { ...progress, done: !progress.done, doneAt: progress.done ? undefined : new Date().toISOString() })

  return (
    <div className="view">
      <div className={`panel session-header slot-${session.slot}`}>
        <div className="panel-head">
          <span className="chip slot-chip">{SLOT_LABEL[session.slot]}</span>
          <span className="dim mono">
            W{session.week} · {formatDay(sessionDate(session, settings))} · {session.minutes}m
          </span>
        </div>
        <h1>{session.title}</h1>
        {session.note && <p className="session-note">{session.note}</p>}
      </div>

      {session.refs.map((code, index) => {
        const item = ITEMS[code]
        if (!item) return null
        const collapsed = index > 0 && (code === 'stuck' || code.startsWith('script-'))
        const repeatsTitle = index === 0 && session.title.startsWith(itemLabel(item))
        return (
          <section key={code} className="panel">
            {collapsed ? (
              <details>
                <summary>{itemLabel(item)}</summary>
                <Markdown source={item.body} />
              </details>
            ) : (
              <>
                {!repeatsTitle && (
                  <h2 className="item-heading">
                    <a href={`#/item/${code}`}>{itemLabel(item)}</a>
                  </h2>
                )}
                <Markdown source={item.body} />
              </>
            )}
          </section>
        )
      })}

      <NotesField key={id} id={id} />

      <button type="button" className={`primary wide ${progress.done ? 'secondary' : ''}`} onClick={toggleDone}>
        {progress.done ? 'Done. Tap to undo' : 'Mark as done'}
      </button>
    </div>
  )
}
