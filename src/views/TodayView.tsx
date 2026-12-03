import { CORE_WEEKS, LAST_WEEK, SESSIONS, phaseOf, sessionsInWeek, weekStart } from '../content/schedule'
import { formatDay, parseISODate, weekNumber } from '../lib/dates'
import { progressOf, useSettings, useStore } from '../lib/store'
import { ProgressBar, SessionCard } from './common'
import { useToday } from '../lib/useToday'

export function TodayView() {
  const settings = useSettings()
  const store = useStore()
  const today = useToday()
  const rawWeek = weekNumber(parseISODate(settings.startDate), today)
  const week = Math.min(Math.max(rawWeek, 1), LAST_WEEK)
  const phase = phaseOf(week)
  const core = SESSIONS.filter((s) => s.week <= CORE_WEEKS)
  const coreDone = core.filter((s) => progressOf(store, s.id).done).length
  const behind = SESSIONS.filter((s) => s.week < week && !progressOf(store, s.id).done)

  return (
    <div className="view">
      {rawWeek < 1 && (
        <div className="notice">Your path starts on {formatDay(weekStart(1, settings))}. Here is week 1.</div>
      )}
      {rawWeek > LAST_WEEK && <div className="notice">You have finished the 52 weeks. Keep the maintenance routine going.</div>}

      <section className="card phase-card">
        <div className="eyebrow">
          Phase {phase.id}: {phase.name} · Week {week}
          {week <= CORE_WEEKS ? ` of ${CORE_WEEKS}` : ''}
        </div>
        <p className="phase-goal">{phase.goal}</p>
        <ProgressBar value={coreDone} total={core.length} />
        <div className="muted small">
          {coreDone} of {core.length} sessions done in the 26-week path
        </div>
      </section>

      <h2>This week</h2>
      <div className="stack">
        {sessionsInWeek(week).map((session) => (
          <SessionCard key={session.id} session={session} />
        ))}
      </div>

      {behind.length > 0 && (
        <>
          <h2>Catch up</h2>
          <p className="muted small">
            {behind.length} earlier session{behind.length === 1 ? '' : 's'} not done. Do the next one, or skip ahead: the order matters more than the dates.
          </p>
          <div className="stack">
            {behind.slice(0, 3).map((session) => (
              <SessionCard key={session.id} session={session} showWeek />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
