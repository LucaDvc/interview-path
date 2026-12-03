import { describe, expect, it } from 'vitest'
import { cardsOfTopic } from './cards'
import type { StoreState } from './merge'
import { weakSpots } from './weak'

function store(entries: Record<string, unknown>): StoreState {
  return { entries: Object.fromEntries(Object.entries(entries).map(([id, data]) => [id, { data, updatedAt: '2027-01-01T00:00:00.000Z' }])), pending: [] }
}

describe('weak spots', () => {
  it('lists topics rated shaky and leaves out OK and solid ones', () => {
    const spots = weakSpots(store({ 'w01-code': { done: true, rating: 1 }, 'w01-design': { done: true, rating: 3 }, 'w05-code': { done: true, rating: 2 } }))
    expect(spots.map((s) => s.code)).toEqual(['L1-1'])
    expect(spots[0]).toMatchObject({ group: 'coding', reason: 'Rated shaky' })
  })

  it('counts missed and shaky flashcards per topic', () => {
    const [a, b] = cardsOfTopic('T3-1')
    const spots = weakSpots(store({ [a.id]: { grade: 'missed', reviews: 1 }, [b.id]: { grade: 'knew', reviews: 1 } }))
    expect(spots).toEqual([{ code: 'T3-1', group: 'java', score: 0.5, reason: '1 of 2 flashcards missed or shaky' }])
  })

  it('uses the last story rehearsal', () => {
    const spots = weakSpots(store({ 'story:S3': { situation: 'x', action: 'y', result: 'z', rehearsals: [{ date: '2027-01-01', rating: 3 }, { date: '2027-01-02', rating: 1 }] } }))
    expect(spots).toEqual([{ code: 'S3', group: 'stories', score: 1, reason: 'Last rehearsal shaky' }])
  })
})
