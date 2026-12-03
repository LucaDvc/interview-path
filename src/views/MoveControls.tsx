import { useState } from 'react'
import type { Session } from '../content/schedule'
import { toISODate } from '../lib/dates'
import { sameDayNextWeek, tomorrow } from '../lib/plan'
import { moveSession } from '../lib/move'
import { useSettings } from '../lib/store'

export function MoveControls({ session, movedTo, today }: { session: Session; movedTo?: string; today: Date }) {
  const settings = useSettings()
  const [message, setMessage] = useState<string>()
  const move = async (to: string | undefined) => setMessage(await moveSession(session, to))
  return (
    <section className="panel">
      <h2 className="label">Move this session</h2>
      <div className="button-row">
        <button type="button" className="secondary" onClick={() => void move(tomorrow(today))}>
          Tomorrow
        </button>
        <button type="button" className="secondary" onClick={() => void move(sameDayNextWeek(session, settings, movedTo))}>
          A week later
        </button>
        {movedTo && (
          <button type="button" className="secondary" onClick={() => void move(undefined)}>
            Back to schedule
          </button>
        )}
      </div>
      <div className="field-row">
        <label className="field-label" htmlFor={`move-${session.id}`}>
          Or pick a day
        </label>
        <input
          id={`move-${session.id}`}
          type="date"
          min={toISODate(today)}
          value={movedTo ?? ''}
          onChange={(e) => e.target.value && void move(e.target.value)}
        />
      </div>
      {message && <p className="small">{message}</p>}
    </section>
  )
}
