import { useState } from 'react'
import { CORE_WEEKS, LAST_WEEK, SESSIONS, phaseOf, weekStart, type Session } from '../content/schedule'
import { formatDay, parseISODate, weekNumber } from '../lib/dates'
import { moveSession } from '../lib/move'
import { plannedDate, plannedWeek, tomorrow } from '../lib/plan'
import { progressOf, useSettings, useStore } from '../lib/store'
import { useToday } from '../lib/useToday'
import { SessionCard } from './common'
import { ProgressMap } from './ProgressMap'

export function TodayView() {
  const settings = useSettings()
  const store = useStore()
  const today = useToday()
  const rawWeek = weekNumber(parseISODate(settings.startDate), today)
  const week = Math.min(Math.max(rawWeek, 1), LAST_WEEK)
  const phase = phaseOf(week)
  const core = SESSIONS.filter((s) => s.week <= CORE_WEEKS)
  const coreDone = core.filter((s) => progressOf(store, s.id).done).length
  const [message, setMessage] = useState<string>()
  const weekOf = (s: Session) => plannedWeek(s, settings, progressOf(store, s.id).movedTo)
  const dateOf = (s: Session) => plannedDate(s, settings, progressOf(store, s.id).movedTo).getTime()
  const thisWeek = SESSIONS.filter((s) => weekOf(s) === week).sort((a, b) => dateOf(a) - dateOf(b))
  const leftThisWeek = thisWeek.filter((s) => !progressOf(store, s.id).done).length
  const behind = SESSIONS.filter((s) => weekOf(s) < week && !progressOf(store, s.id).done)

  return (
    <div className="view">
      <section className="panel hero">
        <div className="panel-head">
          <span className="chip">Phase {phase.id}</span>
          <span className="head-text">{phase.name}</span>
          <span className="dim mono">
            weeks {phase.from}-{phase.to}
          </span>
        </div>
        <div className="hero-week">
          Week {week}
          {week <= CORE_WEEKS && <span className="hero-of">/{CORE_WEEKS}</span>}
        </div>
        {rawWeek < 1 && <p className="hero-start">Starts {formatDay(weekStart(1, settings))}</p>}
        {rawWeek > LAST_WEEK && <p className="hero-start">All 52 weeks done. Keep the maintenance routine going.</p>}
        <p className="hero-goal">{phase.goal}</p>
        <ProgressMap store={store} currentWeek={rawWeek < 1 ? 0 : week} />
        <div className="statusline">
          <span className="sq slot-code">{leftThisWeek} left this week</span>
          {behind.length > 0 && <span className="sq slot-design">{behind.length} to catch up</span>}
          <span className="sq slot-rotating">
            {coreDone}/{core.length} done
          </span>
        </div>
      </section>

      <h2 className="label">This week</h2>
      <div className="track">
        {thisWeek.map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}
      </div>

      {behind.length > 0 && (
        <>
          <h2 className="label">Catch up</h2>
          <p className="muted small">Do the next one, move it to tomorrow, or skip ahead: the order matters more than the dates.</p>
          <div className="track">
            {behind.slice(0, 3).map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                showWeek
                action={
                  <button type="button" className="mini" onClick={async () => setMessage(await moveSession(session, tomorrow(today)))}>
                    Tomorrow
                  </button>
                }
              />
            ))}
          </div>
        </>
      )}
      {message && <p className="small">{message}</p>}
    </div>
  )
}
