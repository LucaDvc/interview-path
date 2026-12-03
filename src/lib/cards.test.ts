import { describe, expect, it } from 'vitest'
import { CARDS, NEW_PER_DAY, cardsOfTopic, emptyState, nextState, questionsOf, reviewQueue, type CardState } from './cards'
import { parseISODate } from './dates'

const today = parseISODate('2027-01-10')

describe('flashcards', () => {
  it('reads the numbered questions of every Java topic', () => {
    for (let n = 1; n <= 10; n++) expect(cardsOfTopic(`T3-${n}`)).toHaveLength(5)
  })

  it('reads a quoted question and skips an instruction', () => {
    expect(questionsOf('**Answer out loud:** "How do you limit the damage?"')).toEqual(['How do you limit the damage?'])
    expect(questionsOf('**Answer out loud:** the whole design in 15 minutes.')).toEqual([])
  })

  it('moves a known card up a box and a missed one back to the start', () => {
    const known = nextState({ ...emptyState(), box: 2, reviews: 3 }, 'knew', today)
    expect(known).toMatchObject({ box: 3, due: '2027-01-18', reviews: 4 })
    expect(nextState({ ...emptyState(), box: 4, reviews: 5 }, 'missed', today)).toMatchObject({ box: 0, due: '2027-01-11' })
    expect(nextState({ ...emptyState(), box: 2, reviews: 3 }, 'shaky', today)).toMatchObject({ box: 2, due: '2027-01-14' })
  })

  it('records the first review day once', () => {
    const first = nextState(emptyState(), 'knew', today)
    expect(first.firstReviewed).toBe('2027-01-10')
    expect(nextState(first, 'knew', parseISODate('2027-01-12')).firstReviewed).toBe('2027-01-10')
  })

  it('queues due cards first, then a few new ones, only from unlocked topics', () => {
    const [a, b] = cardsOfTopic('T3-1')
    const states: Record<string, CardState> = {
      [b.id]: { ...emptyState(), reviews: 1, due: '2027-01-09', box: 1 },
      [a.id]: { ...emptyState(), reviews: 1, due: '2027-01-12', box: 1 },
    }
    const queue = reviewQueue(states, new Set(['T3-1', 'T3-2']), today)
    expect(queue[0].id).toBe(b.id)
    expect(queue.map((c) => c.id)).not.toContain(a.id)
    expect(queue).toHaveLength(1 + NEW_PER_DAY)
    expect(queue.every((c) => c.topic === 'T3-1' || c.topic === 'T3-2')).toBe(true)
  })

  it('stops adding new cards once the day allowance is used', () => {
    const states: Record<string, CardState> = {}
    for (const card of CARDS.filter((c) => c.topic === 'T3-1')) states[card.id] = { ...emptyState(), reviews: 1, due: '2027-01-20', firstReviewed: '2027-01-10' }
    expect(reviewQueue(states, new Set(['T3-1', 'T3-2']), today)).toHaveLength(0)
  })
})
