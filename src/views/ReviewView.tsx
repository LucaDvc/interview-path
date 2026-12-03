import { useState } from 'react'
import { nextState, reviewQueue, topicTitle, type Grade } from '../lib/cards'
import { cardStateOf, cardStates, unlockedTopics } from '../lib/practice'
import { getState, setEntry, useStore } from '../lib/store'
import { useToday } from '../lib/useToday'
import { Markdown, SavedTextArea } from './common'

const GRADES: { grade: Grade; label: string; className: string }[] = [
  { grade: 'missed', label: 'Missed', className: 'rate-shaky' },
  { grade: 'shaky', label: 'Shaky', className: 'rate-ok' },
  { grade: 'knew', label: 'Knew it', className: 'rate-solid' },
]

export function ReviewView() {
  const today = useToday()
  const store = useStore()
  const [queue] = useState(() => reviewQueue(cardStates(getState()), unlockedTopics(getState(), today), today))
  const [index, setIndex] = useState(0)
  const [shown, setShown] = useState(false)

  if (queue.length === 0) {
    return (
      <div className="view">
        <section className="panel">
          <h2>Nothing to review</h2>
          <p className="muted small">Cards open as you reach each Java and AI topic in the schedule. Come back tomorrow.</p>
          <a className="button-link" href="#/practice">
            Back to practice
          </a>
        </section>
      </div>
    )
  }

  if (index >= queue.length) {
    return (
      <div className="view">
        <section className="panel">
          <h2>Done for today</h2>
          <p className="muted small">{queue.length} cards reviewed. Missed ones come back tomorrow.</p>
          <a className="button-link" href="#/practice">
            Back to practice
          </a>
        </section>
      </div>
    )
  }

  const card = queue[index]
  const state = cardStateOf(store, card.id)
  const grade = (value: Grade) => {
    setEntry(card.id, nextState(cardStateOf(getState(), card.id), value, today))
    setShown(false)
    setIndex(index + 1)
  }

  return (
    <div className="view">
      <div className="review-progress mono dim">
        Card {index + 1} of {queue.length}
      </div>
      <section className="panel flashcard">
        <div className="panel-head">
          <a className="chip" href={`#/item/${card.topic}`}>
            {card.topic}
          </a>
          <span className="dim small">{topicTitle(card.topic)}</span>
        </div>
        <div className="flash-question">
          <Markdown source={card.question} />
        </div>
        {!shown ? (
          <>
            <p className="muted small">Answer out loud first.</p>
            <button type="button" className="primary wide" onClick={() => setShown(true)}>
              Show my answer
            </button>
          </>
        ) : (
          <>
            {state.answer ? (
              <div className="flash-answer">
                <Markdown source={state.answer} />
              </div>
            ) : (
              <SavedTextArea
                key={card.id}
                id={`answer-${card.id}`}
                label="No answer written yet. Check the docs, then write one line"
                rows={3}
                value={state.answer}
                onSave={(answer) => setEntry(card.id, { ...cardStateOf(getState(), card.id), answer })}
              />
            )}
            <div className="rating-row">
              {GRADES.map((g) => (
                <button key={g.grade} type="button" className={`rate ${g.className}`} onClick={() => grade(g.grade)}>
                  {g.label}
                </button>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}
