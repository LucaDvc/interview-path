import { GROUPS, ITEMS, itemLabel } from '../content/library'
import type { GroupId } from '../content/library'
import { useStore } from '../lib/store'
import { weakSpots, type WeakSpot } from '../lib/weak'

export function WeakList({ spots, empty }: { spots: WeakSpot[]; empty: string }) {
  if (spots.length === 0) return <p className="muted small">{empty}</p>
  return (
    <ul className="item-list">
      {spots.map((spot) => (
        <li key={spot.code}>
          <a href={`#/item/${spot.code}`} className="weak-row">
            <span>{itemLabel(ITEMS[spot.code])}</span>
            <span className={`chip ${spot.score >= 1 ? 'chip-bad' : 'chip-warn'}`}>{spot.reason}</span>
          </a>
        </li>
      ))}
    </ul>
  )
}

/** The weakest items in the given groups, for sessions that say "your weakest". */
export function WeakestFor({ groups }: { groups: GroupId[] }) {
  const store = useStore()
  const spots = weakSpots(store).filter((spot) => groups.includes(spot.group)).slice(0, 3)
  return (
    <section className="panel">
      <h2 className="label">Your weakest so far</h2>
      <WeakList spots={spots} empty="Nothing rated weak here yet. Rate your sessions and review flashcards, and this fills in." />
    </section>
  )
}

export function WeakView() {
  const store = useStore()
  const spots = weakSpots(store)
  return (
    <div className="view">
      <p className="muted small">From your session ratings, flashcard grades and story rehearsals. Worst first.</p>
      {spots.length === 0 && <p className="muted small">Nothing yet. Rate sessions when you finish them, and this list fills in.</p>}
      {GROUPS.filter((group) => spots.some((s) => s.group === group.id)).map((group) => (
        <section key={group.id}>
          <h2 className="label">{group.name}</h2>
          <WeakList spots={spots.filter((s) => s.group === group.id)} empty="" />
        </section>
      ))}
    </div>
  )
}
