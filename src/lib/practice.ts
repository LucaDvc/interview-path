import { SESSIONS } from '../content/schedule'
import { CARDS, emptyState, type CardState } from './cards'
import { parseISODate, weekNumber } from './dates'
import type { StoreState } from './merge'
import { dataOf, progressOf, settingsOf } from './store'

export function cardStateOf(store: StoreState, id: string): CardState {
  return { ...emptyState(), ...dataOf<CardState>(store, id) }
}

export function cardStates(store: StoreState): Record<string, CardState> {
  return Object.fromEntries(CARDS.map((card) => [card.id, cardStateOf(store, card.id)]))
}

export function currentWeek(store: StoreState, today: Date): number {
  return weekNumber(parseISODate(settingsOf(store).startDate), today)
}

/** A topic's flashcards open once you reach its session in the schedule, or finish it early. */
export function unlockedTopics(store: StoreState, today: Date): Set<string> {
  const week = currentWeek(store, today)
  const topics = new Set(CARDS.map((card) => card.topic))
  const open = SESSIONS.filter((s) => topics.has(s.refs[0]) && (s.week <= week || progressOf(store, s.id).done)).map((s) => s.refs[0])
  return new Set(open)
}
