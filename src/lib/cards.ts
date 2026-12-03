import { ITEMS, itemsInGroup } from '../content/library'
import { addDays, parseISODate, toISODate } from './dates'

export type Grade = 'missed' | 'shaky' | 'knew'

export interface Card {
  id: string
  topic: string
  question: string
}

export interface CardState {
  box: number
  due: string
  answer: string
  grade?: Grade
  reviews: number
  firstReviewed?: string
}

/** Days until the next review for each box. */
export const INTERVALS = [1, 2, 4, 8, 16, 32, 64]
export const NEW_PER_DAY = 5

const QUESTIONS_HEADING = /^\*\*Answer out loud[^*]*\*\*(.*)$/

/** The questions under a topic's "Answer out loud" heading: a numbered list, or one quoted question on the heading line. */
export function questionsOf(body: string): string[] {
  const lines = body.split('\n')
  const start = lines.findIndex((line) => QUESTIONS_HEADING.test(line.trim()))
  if (start < 0) return []
  const inline = lines[start].trim().match(QUESTIONS_HEADING)?.[1].trim() ?? ''
  if (inline) return /^".+"$/.test(inline) ? [inline.slice(1, -1)] : []
  const questions: string[] = []
  for (const line of lines.slice(start + 1)) {
    const numbered = line.match(/^\d+\.\s+(.*)$/)
    if (numbered) questions.push(numbered[1].trim())
    else if (line.trim() && questions.length > 0) break
  }
  return questions
}

export const CARDS: Card[] = [...itemsInGroup('java'), ...itemsInGroup('ai')].flatMap((item) =>
  questionsOf(item.body).map((question, index) => ({ id: `card:${item.code}:${index + 1}`, topic: item.code, question })),
)

export function cardsOfTopic(topic: string): Card[] {
  return CARDS.filter((card) => card.topic === topic)
}

export function topicTitle(topic: string): string {
  return ITEMS[topic]?.title ?? topic
}

export function emptyState(): CardState {
  return { box: 0, due: '', answer: '', reviews: 0 }
}

export function nextState(state: CardState, grade: Grade, today: Date): CardState {
  const box = grade === 'missed' ? 0 : grade === 'shaky' ? state.box : Math.min(state.box + 1, INTERVALS.length - 1)
  return {
    ...state,
    box,
    grade,
    due: toISODate(addDays(today, INTERVALS[box])),
    reviews: state.reviews + 1,
    firstReviewed: state.firstReviewed ?? toISODate(today),
  }
}

/** Due cards first, oldest due date first, then up to the day's allowance of new cards from unlocked topics. */
export function reviewQueue(states: Record<string, CardState | undefined>, unlocked: Set<string>, today: Date): Card[] {
  const todayIso = toISODate(today)
  const open = CARDS.filter((card) => unlocked.has(card.topic))
  const due = open
    .filter((card) => (states[card.id]?.reviews ?? 0) > 0 && states[card.id]!.due <= todayIso)
    .sort((a, b) => states[a.id]!.due.localeCompare(states[b.id]!.due))
  const newToday = open.filter((card) => states[card.id]?.firstReviewed === todayIso).length
  const fresh = open.filter((card) => (states[card.id]?.reviews ?? 0) === 0).slice(0, Math.max(0, NEW_PER_DAY - newToday))
  return [...due, ...fresh]
}

export function daysUntil(due: string, today: Date): number {
  return Math.round((parseISODate(due).getTime() - parseISODate(toISODate(today)).getTime()) / 86_400_000)
}
