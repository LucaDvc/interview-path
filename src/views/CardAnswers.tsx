import { cardsOfTopic } from '../lib/cards'
import { cardStateOf } from '../lib/practice'
import { getState, setEntry, useStore } from '../lib/store'
import { SavedTextArea } from './common'

/** The topic's flashcard questions, each with your one-line answer. */
export function CardAnswers({ topic }: { topic: string }) {
  const store = useStore()
  const cards = cardsOfTopic(topic)
  if (cards.length === 0) return null
  return (
    <section className="panel">
      <h2 className="label">Flashcards</h2>
      <p className="muted small">Answer out loud first, then check the docs and write a one-line answer. These come back in your reviews.</p>
      {cards.map((card, index) => (
        <SavedTextArea
          key={card.id}
          id={card.id}
          label={`${index + 1}. ${card.question}`}
          rows={2}
          value={cardStateOf(store, card.id).answer}
          onSave={(answer) => setEntry(card.id, { ...cardStateOf(getState(), card.id), answer })}
        />
      ))}
    </section>
  )
}
