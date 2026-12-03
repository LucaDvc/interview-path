import { useEffect, useRef, useState } from 'react'
import { ITEMS, itemLabel } from '../content/library'
import { SESSIONS, SESSIONS_BY_ID, SLOT_LABEL, type Session } from '../content/schedule'
import { STEPS } from '../content/steps'
import { refreshEvent } from '../lib/calendar'
import { atStep, clearRun, elapsedMs, freshRun, savedRun, saveRun, togglePause, type RunState } from '../lib/run'
import { getState, progressOf, updateProgress, useStore } from '../lib/store'
import { storyId } from '../lib/stories'
import { formatClock, useNow } from '../lib/useNow'
import { buzz, useWakeLock } from '../lib/useWakeLock'
import { Markdown, RatingPicker, SavedTextArea } from './common'

const AI_OFF_KINDS = new Set(['exercise', 'patterns'])
const STORY_KINDS = new Set(['stories', 'story-new', 'rehearse'])

function previousNote(session: Session, store: ReturnType<typeof getState>): { session: Session; note: string } | undefined {
  const index = SESSIONS.findIndex((s) => s.id === session.id)
  for (let i = index - 1; i >= 0; i--) {
    const earlier = SESSIONS[i]
    const note = progressOf(store, earlier.id).note.trim()
    if (earlier.slot === session.slot && note) return { session: earlier, note }
  }
  return undefined
}

function startRun(id: string): RunState {
  const saved = savedRun()
  return saved?.sessionId === id ? saved : freshRun(id, Date.now())
}

function RunMaterial({ session }: { session: Session }) {
  const refs = session.refs.filter((code) => ITEMS[code])
  return (
    <section className="panel">
      <h2 className="label">Material</h2>
      {STORY_KINDS.has(session.kind) && (
        <p className="small">
          Write and rehearse in the <a href="#/stories">story bank</a>.
        </p>
      )}
      {refs.map((code) =>
        STORY_KINDS.has(session.kind) && code.startsWith('S') ? (
          <p key={code} className="small">
            <a href={`#/story/${encodeURIComponent(storyId(code))}`}>{itemLabel(ITEMS[code])}</a>
          </p>
        ) : (
          <details key={code} className="material">
            <summary>{itemLabel(ITEMS[code])}</summary>
            <Markdown source={ITEMS[code].body} />
          </details>
        ),
      )}
    </section>
  )
}

function WrapUp({ session, onFinish }: { session: Session; onFinish: () => void }) {
  const store = useStore()
  const progress = progressOf(store, session.id)
  const [message, setMessage] = useState<string>()
  const finish = async () => {
    updateProgress(session.id, { done: true, doneAt: new Date().toISOString() })
    onFinish()
    try {
      await refreshEvent(session)
    } catch (error) {
      setMessage(`Saved. Google Calendar was not updated: ${error instanceof Error ? error.message : String(error)}`)
      return
    }
    window.location.hash = `#/session/${session.id}`
  }
  return (
    <section className="panel">
      <h2>Wrap up</h2>
      <RatingPicker value={progress.rating} onPick={(rating) => updateProgress(session.id, { rating })} />
      <SavedTextArea
        id={`run-note-${session.id}`}
        label="Notes: what went wrong, what to remember"
        rows={5}
        value={progress.note}
        onSave={(note) => updateProgress(session.id, { note })}
      />
      <button type="button" className="primary wide" onClick={() => void finish()}>
        {progress.done ? 'Save and close' : 'Mark as done'}
      </button>
      {message && <p className="small">{message}</p>}
    </section>
  )
}

export function RunView({ id }: { id: string }) {
  useWakeLock()
  const store = useStore()
  const session = SESSIONS_BY_ID[id]
  const [run, setRunState] = useState<RunState>(() => startRun(id))
  const finished = session ? run.step >= STEPS[session.kind].length : false
  const now = useNow(Boolean(session) && !finished && run.pausedAt === undefined)
  const fired = useRef(new Set<string>())

  const setRun = (next: RunState) => {
    saveRun(next)
    setRunState(next)
  }

  const steps = session ? STEPS[session.kind] : []
  const step = steps[run.step]
  const elapsed = elapsedMs(run, now)
  const remaining = step ? step.minutes * 60_000 - elapsed : 0

  useEffect(() => {
    if (!step) return
    const key = (what: string) => `${run.step}:${run.startedAt}:${what}`
    for (const cue of step.cues ?? []) {
      if (elapsed >= cue.atMinute * 60_000 && !fired.current.has(key(cue.text))) {
        fired.current.add(key(cue.text))
        buzz([150])
      }
    }
    if (remaining <= 0 && !fired.current.has(key('end'))) {
      fired.current.add(key('end'))
      buzz([300, 150, 300])
    }
  }, [elapsed, remaining, step, run.step, run.startedAt])

  if (!session) return <div className="view">Session not found.</div>

  const last = previousNote(session, store)
  const go = (index: number) => setRun(atStep(run, index, Date.now()))
  const cueNow = [...(step?.cues ?? [])].reverse().find((cue) => elapsed >= cue.atMinute * 60_000)

  return (
    <div className="view">
      <div className={`panel run-head slot-${session.slot}`}>
        <div className="panel-head">
          <span className="chip slot-chip">{SLOT_LABEL[session.slot]}</span>
          {AI_OFF_KINDS.has(session.kind) && <span className="chip chip-bad">AI off</span>}
          <span className="dim mono">{session.minutes}m</span>
        </div>
        <h1>{session.title}</h1>
        <div className="step-bar" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={i} className={`step-seg ${i < run.step ? 'done' : i === run.step ? 'now' : ''}`} style={{ flexGrow: s.minutes }} />
          ))}
        </div>
      </div>

      {last && (
        <section className="panel last-note">
          <h2 className="label">Last time, W{last.session.week}</h2>
          <p className="small">{last.note}</p>
        </section>
      )}

      {step ? (
        <section className="panel">
          <div className="panel-head">
            <span className="chip">
              Step {run.step + 1}/{steps.length}
            </span>
            <span className="head-text">{step.title}</span>
          </div>
          <div className={`timer ${remaining < 0 ? 'over' : ''} ${run.pausedAt !== undefined ? 'paused' : ''}`}>{formatClock(remaining)}</div>
          {step.detail && <p className="small">{step.detail}</p>}
          {cueNow && <p className="cue mono">{cueNow.text}</p>}
          {remaining < 0 && <p className="cue mono">Time is up. Wrap this step and move on.</p>}
          <div className="button-row run-buttons">
            <button type="button" className="secondary" disabled={run.step === 0} onClick={() => go(run.step - 1)}>
              Back
            </button>
            <button type="button" className="secondary" onClick={() => setRun(togglePause(run, Date.now()))}>
              {run.pausedAt === undefined ? 'Pause' : 'Resume'}
            </button>
            <button type="button" className="primary" onClick={() => go(run.step + 1)}>
              {run.step === steps.length - 1 ? 'Finish' : 'Next step'}
            </button>
          </div>
          <ol className="step-list">
            {steps.map((s, i) => (
              <li key={i} className={i < run.step ? 'done' : i === run.step ? 'now' : ''}>
                <span>{s.title}</span>
                <span className="mono dim">{s.minutes}m</span>
              </li>
            ))}
          </ol>
        </section>
      ) : (
        <>
          <WrapUp session={session} onFinish={clearRun} />
          <button type="button" className="link-button" onClick={() => go(steps.length - 1)}>
            Back to the last step
          </button>
        </>
      )}

      <RunMaterial session={session} />
    </div>
  )
}
