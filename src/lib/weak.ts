import { ITEMS, type GroupId } from '../content/library'
import { SESSIONS } from '../content/schedule'
import { CARDS, type CardState } from './cards'
import type { StoreState } from './merge'
import { progressOf } from './store'
import { allStories, lastRehearsal } from './stories'

export interface WeakSpot {
  code: string
  group: GroupId
  score: number
  reason: string
}

const TOPIC_GROUPS: GroupId[] = ['coding', 'patterns', 'design', 'java', 'ai', 'stories']
const RATING_SCORE = { 1: 1, 2: 0.25, 3: 0 } as const
const GRADE_SCORE = { missed: 1, shaky: 0.5, knew: 0 } as const
export const WEAK_THRESHOLD = 0.5

function topicsOf(refs: string[]): string[] {
  return refs.filter((ref) => ITEMS[ref] && TOPIC_GROUPS.includes(ITEMS[ref].group) && ref !== 'stuck')
}

/** Topics that look weak, worst first: from your session ratings, flashcard grades and story rehearsals. */
export function weakSpots(store: StoreState): WeakSpot[] {
  const found = new Map<string, WeakSpot>()
  const keep = (spot: WeakSpot) => {
    const current = found.get(spot.code)
    if (!current || spot.score > current.score) found.set(spot.code, spot)
  }

  const latestRating = new Map<string, { score: number; at: string }>()
  for (const session of SESSIONS) {
    const progress = progressOf(store, session.id)
    if (!progress.rating) continue
    const at = store.entries[session.id]?.updatedAt ?? ''
    for (const code of topicsOf(session.refs)) {
      const previous = latestRating.get(code)
      if (!previous || at > previous.at) latestRating.set(code, { score: RATING_SCORE[progress.rating], at })
    }
  }
  for (const [code, { score }] of latestRating) {
    keep({ code, group: ITEMS[code].group, score, reason: score === 1 ? 'Rated shaky' : 'Rated OK' })
  }

  const byTopic = new Map<string, number[]>()
  for (const card of CARDS) {
    const grade = (store.entries[card.id]?.data as CardState | undefined)?.grade
    if (!grade) continue
    byTopic.set(card.topic, [...(byTopic.get(card.topic) ?? []), GRADE_SCORE[grade]])
  }
  for (const [code, scores] of byTopic) {
    const score = scores.reduce((a, b) => a + b, 0) / scores.length
    const misses = scores.filter((s) => s > 0).length
    keep({ code, group: ITEMS[code].group, score, reason: `${misses} of ${scores.length} flashcards missed or shaky` })
  }

  for (const story of allStories(store)) {
    const last = lastRehearsal(story.data)
    if (!story.code || !last) continue
    keep({ code: story.code, group: 'stories', score: RATING_SCORE[last.rating], reason: last.rating === 1 ? 'Last rehearsal shaky' : 'Last rehearsal OK' })
  }

  return [...found.values()].filter((spot) => spot.score >= WEAK_THRESHOLD).sort((a, b) => b.score - a.score || a.code.localeCompare(b.code))
}
