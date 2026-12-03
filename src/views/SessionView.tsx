import { useEffect } from 'react'
import { ITEMS, itemLabel } from '../content/library'
import { SESSIONS_BY_ID, SLOT_LABEL } from '../content/schedule'
import { STEPS } from '../content/steps'
import { formatDay } from '../lib/dates'
import { preloadGoogle } from '../lib/gcal'
import { plannedDate } from '../lib/plan'
import { savedRun } from '../lib/run'
import { progressOf, updateProgress, useSettings, useStore } from '../lib/store'
import { useToday } from '../lib/useToday'
import { Markdown, RatingPicker, SavedTextArea } from './common'
import { MoveControls } from './MoveControls'
import { WeakestFor } from './WeakView'

export function SessionView({ id }: { id: string }) {
  const session = SESSIONS_BY_ID[id]
  const settings = useSettings()
  const store = useStore()
  const today = useToday()
  const progress = progressOf(store, id)

  useEffect(() => preloadGoogle(), [])

  if (!session) return <div className="view">Session not found.</div>

  const toggleDone = () => updateProgress(id, { done: !progress.done, doneAt: progress.done ? undefined : new Date().toISOString() })
  const inProgress = savedRun()?.sessionId === id

  return (
    <div className="view">
      <div className={`panel session-header slot-${session.slot}`}>
        <div className="panel-head">
          <span className="chip slot-chip">{SLOT_LABEL[session.slot]}</span>
          {progress.movedTo && <span className="chip chip-muted">Moved</span>}
          <span className="dim mono">
            W{session.week} · {formatDay(plannedDate(session, settings, progress.movedTo))} · {session.minutes}m
          </span>
        </div>
        <h1>{session.title}</h1>
        {session.note && <p className="session-note">{session.note}</p>}
        <a className="button-link primary-link" href={`#/run/${session.id}`}>
          {inProgress ? 'Resume session' : progress.done ? 'Run it again' : 'Start session'}
        </a>
        <p className="mono dim steps-preview">{STEPS[session.kind].map((step) => `${step.title} ${step.minutes}m`).join(' → ')}</p>
      </div>

      {session.weakest && <WeakestFor groups={session.weakest} />}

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

      <section className="panel">
        <SavedTextArea
          key={id}
          id="note"
          label="Notes: what went wrong, what to remember"
          rows={5}
          value={progress.note}
          onSave={(note) => updateProgress(id, { note })}
        />
      </section>

      <button type="button" className={`primary wide ${progress.done ? 'secondary' : ''}`} onClick={toggleDone}>
        {progress.done ? 'Done. Tap to undo' : 'Mark as done'}
      </button>
      {progress.done && (
        <section className="panel">
          <RatingPicker value={progress.rating} onPick={(rating) => updateProgress(id, { rating })} />
        </section>
      )}
      {!progress.done && <MoveControls session={session} movedTo={progress.movedTo} today={today} />}
    </div>
  )
}
