import { itemsInGroup } from '../content/library'
import type { Rating } from './store'
import type { StoreState } from './merge'
import { parseISODate, toISODate } from './dates'

export interface Rehearsal {
  date: string
  rating: Rating
}

export interface StoryData {
  title: string
  facts: string
  situation: string
  action: string
  result: string
  differently: string
  followups: string
  rehearsals: Rehearsal[]
}

export interface Story {
  id: string
  code?: string
  title: string
  data: StoryData
}

export const STORY_FIELDS: { key: 'facts' | 'situation' | 'action' | 'result' | 'differently' | 'followups'; label: string; rows: number }[] = [
  { key: 'facts', label: 'Facts: dates, numbers, links', rows: 3 },
  { key: 'situation', label: 'Situation, in two sentences', rows: 3 },
  { key: 'action', label: 'What you specifically did', rows: 5 },
  { key: 'result', label: 'The result, with a number', rows: 3 },
  { key: 'differently', label: 'What you would do differently', rows: 3 },
  { key: 'followups', label: 'Follow-ups: why that choice, what went wrong, what others thought', rows: 4 },
]

export const REHEARSE_EVERY_DAYS = 21
export const MAX_REHEARSALS = 20
const CUSTOM_PREFIX = 'story:custom-'

function storyData(value: unknown, title: string): StoryData {
  const data = (value ?? {}) as Partial<StoryData>
  return {
    title: data.title ?? title,
    facts: data.facts ?? '',
    situation: data.situation ?? '',
    action: data.action ?? '',
    result: data.result ?? '',
    differently: data.differently ?? '',
    followups: data.followups ?? '',
    rehearsals: data.rehearsals ?? [],
  }
}

export function storyId(code: string): string {
  return `story:${code}`
}

export function newStoryId(now: Date): string {
  return `${CUSTOM_PREFIX}${now.getTime().toString(36)}`
}

export function allStories(store: StoreState): Story[] {
  const builtIn = itemsInGroup('stories').map((item) => ({
    id: storyId(item.code),
    code: item.code,
    title: item.title,
    data: storyData(store.entries[storyId(item.code)]?.data, item.title),
  }))
  const custom = Object.keys(store.entries)
    .filter((id) => id.startsWith(CUSTOM_PREFIX))
    .sort()
    .map((id) => {
      const data = storyData(store.entries[id].data, 'Untitled story')
      return { id, title: data.title, data }
    })
  return [...builtIn, ...custom]
}

export function storyById(store: StoreState, id: string): Story | undefined {
  return allStories(store).find((story) => story.id === id)
}

export function isWritten(data: StoryData): boolean {
  return Boolean(data.situation.trim() && data.action.trim() && data.result.trim())
}

export function lastRehearsal(data: StoryData): Rehearsal | undefined {
  return data.rehearsals[data.rehearsals.length - 1]
}

export function daysSince(date: string, today: Date): number {
  return Math.round((parseISODate(toISODate(today)).getTime() - parseISODate(date).getTime()) / 86_400_000)
}

export function needsRehearsal(data: StoryData, today: Date): boolean {
  const last = lastRehearsal(data)
  return isWritten(data) && (!last || daysSince(last.date, today) >= REHEARSE_EVERY_DAYS)
}

export function withRehearsal(data: StoryData, rating: Rating, today: Date): StoryData {
  return { ...data, rehearsals: [...data.rehearsals, { date: toISODate(today), rating }].slice(-MAX_REHEARSALS) }
}
