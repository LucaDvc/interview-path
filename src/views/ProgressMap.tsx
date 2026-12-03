import { CORE_WEEKS, PHASES, sessionsInWeek, type Slot } from '../content/schedule'
import { progressOf } from '../lib/store'
import type { StoreState } from '../lib/merge'

const ROWS: { slot: Exclude<Slot, 'long'>; label: string }[] = [
  { slot: 'code', label: 'Coding' },
  { slot: 'design', label: 'Design' },
  { slot: 'rotating', label: 'Rotating' },
]

function cellClass(week: number, slot: Slot, store: StoreState, currentWeek: number): string {
  const sessions = sessionsInWeek(week)
  const long = sessions.find((s) => s.slot === 'long')
  const session = long ?? sessions.find((s) => s.slot === slot)
  const done = session ? progressOf(store, session.id).done : false
  const classes = ['map-cell', done ? 'done' : 'open']
  if (long) classes.push('slot-long')
  if (week === currentWeek) classes.push('now')
  if (week < currentWeek && !done) classes.push('missed')
  return classes.join(' ')
}

/** The 26-week path as a grid of pixel blocks: one row per weekly session, one column per week. */
export function ProgressMap({ store, currentWeek }: { store: StoreState; currentWeek: number }) {
  const phases = PHASES.filter((phase) => phase.from <= CORE_WEEKS)
  return (
    <div className="map" role="img" aria-label={`Sessions done over the ${CORE_WEEKS}-week path, now in week ${currentWeek}`}>
      <div className="map-phases">
        {phases.map((phase) => {
          const weeks = Array.from({ length: phase.to - phase.from + 1 }, (_, i) => phase.from + i)
          return (
            <div key={phase.id} className="map-phase" style={{ flexGrow: weeks.length }}>
              {ROWS.map((row) => (
                <div key={row.slot} className={`map-row slot-${row.slot}`}>
                  {weeks.map((week) => (
                    <span key={week} className={cellClass(week, row.slot, store, currentWeek)} />
                  ))}
                </div>
              ))}
              <div className="map-phase-name">
                {phase.name} <span className="dim">{phase.from}-{phase.to}</span>
              </div>
            </div>
          )
        })}
      </div>
      <div className="map-legend" aria-hidden="true">
        {ROWS.map((row) => (
          <span key={row.slot} className={`key slot-${row.slot}`}>
            {row.label}
          </span>
        ))}
        <span className="key slot-long">Long day</span>
      </div>
    </div>
  )
}
