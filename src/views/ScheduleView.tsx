import { useEffect } from 'react'
import { LAST_WEEK, PHASES, sessionsInWeek, weekStart } from '../content/schedule'
import { formatDay, parseISODate, weekNumber } from '../lib/dates'
import { progressOf, useSettings, useStore } from '../lib/store'
import { SessionCard } from './common'
import { useToday } from '../lib/useToday'

export function ScheduleView() {
  const settings = useSettings()
  const store = useStore()
  const today = useToday()
  const current = weekNumber(parseISODate(settings.startDate), today)

  useEffect(() => {
    document.getElementById(`week-${Math.min(Math.max(current, 1), LAST_WEEK)}`)?.scrollIntoView({ block: 'start' })
  }, [current])

  return (
    <div className="view">
      {PHASES.map((phase) => (
        <section key={phase.id}>
          <div className="phase-head">
            <span className="chip">Phase {phase.id}</span>
            <h2>{phase.name}</h2>
          </div>
          <p className="muted small">{phase.goal}</p>
          {Array.from({ length: phase.to - phase.from + 1 }, (_, i) => phase.from + i).map((week) => {
            const sessions = sessionsInWeek(week)
            const done = sessions.filter((s) => progressOf(store, s.id).done).length
            return (
              <div key={week} id={`week-${week}`} className={`week ${week === current ? 'current-week' : ''}`}>
                <div className={`week-head ${done === sessions.length ? 'all-done' : done > 0 ? 'some-done' : ''}`}>
                  <span className="station" aria-hidden="true" />
                  <span className="week-name">Week {week}</span>
                  <span className="mono dim">{formatDay(weekStart(week, settings))}</span>
                  {week === current && <span className="chip chip-now">Now</span>}
                  <span className="week-count mono">
                    {done}/{sessions.length}
                  </span>
                </div>
                <div className="track">
                  {sessions.map((session) => (
                    <SessionCard key={session.id} session={session} />
                  ))}
                </div>
              </div>
            )
          })}
        </section>
      ))}
    </div>
  )
}
