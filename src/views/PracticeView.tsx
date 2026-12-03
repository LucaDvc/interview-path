import { useState } from 'react'
import { CARDS, reviewQueue } from '../lib/cards'
import { cardStates, unlockedTopics } from '../lib/practice'
import { getState, useStore } from '../lib/store'
import { allStories, isWritten, needsRehearsal } from '../lib/stories'
import { useToday } from '../lib/useToday'
import { weakSpots } from '../lib/weak'
import { WeakList } from './WeakView'

export function PracticeView() {
  const store = useStore()
  const today = useToday()
  const [unlocked] = useState(() => unlockedTopics(getState(), today))
  const due = reviewQueue(cardStates(store), unlocked, today).length
  const open = CARDS.filter((card) => unlocked.has(card.topic)).length
  const stories = allStories(store)
  const written = stories.filter((s) => isWritten(s.data)).length
  const toRehearse = stories.filter((s) => needsRehearsal(s.data, today)).length
  const weak = weakSpots(store)

  return (
    <div className="view">
      <section className="panel">
        <div className="panel-head">
          <span className="chip">Flashcards</span>
          <span className="head-text">{due === 0 ? 'Nothing due today' : `${due} to review today`}</span>
        </div>
        <p className="muted small">
          {open} of {CARDS.length} cards open. Each Java and AI topic's cards open when you reach it in the schedule.
        </p>
        <a className={`button-link ${due === 0 ? 'disabled' : 'primary-link'}`} href="#/review" aria-disabled={due === 0}>
          Start review
        </a>
      </section>

      <section className="panel">
        <div className="panel-head">
          <span className="chip">Story bank</span>
          <span className="head-text">
            {written} of {stories.length} written
          </span>
        </div>
        <p className="muted small">{toRehearse > 0 ? `${toRehearse} due for a rehearsal.` : 'Nothing due for a rehearsal.'}</p>
        <a className="button-link" href="#/stories">
          Open the story bank
        </a>
      </section>

      <section className="panel">
        <div className="panel-head">
          <span className="chip">Weak spots</span>
          <span className="head-text">{weak.length === 0 ? 'None yet' : `${weak.length} topics`}</span>
        </div>
        <WeakList spots={weak.slice(0, 3)} empty="Rate your sessions when you finish them, and your weakest topics show here." />
        {weak.length > 3 && (
          <a className="button-link" href="#/weak">
            See all
          </a>
        )}
      </section>
    </div>
  )
}
