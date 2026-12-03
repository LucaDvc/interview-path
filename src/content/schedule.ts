import { requireItem } from './library'
import { addDays, parseISODate, weekdayIndex } from '../lib/dates'
import type { Settings } from '../lib/settings'

export type Slot = 'code' | 'design' | 'rotating' | 'long'

export interface Session {
  id: string
  week: number
  slot: Slot
  title: string
  refs: string[]
  minutes: number
  note?: string
}

export interface Phase {
  id: number
  name: string
  from: number
  to: number
  goal: string
}

export const CORE_WEEKS = 26
export const LAST_WEEK = 52

export const PHASES: Phase[] = [
  { id: 1, name: 'Rebuild', from: 1, to: 8, goal: 'Hand coding back to comfortable on practical problems, and the first four stories drafted.' },
  { id: 2, name: 'Deepen', from: 9, to: 16, goal: 'Concurrency by hand, the first algorithm patterns, and design answers given in full, out loud.' },
  { id: 3, name: 'Full mock loops', from: 17, to: 26, goal: 'The rest of the patterns, two full mock loops, and every story rehearsed under time.' },
  { id: 4, name: 'Maintenance', from: 27, to: LAST_WEEK, goal: 'Stay ready at about 1.5 hours a week.' },
]

export const SLOT_LABEL: Record<Slot, string> = {
  code: 'Hand coding',
  design: 'Design drill',
  rotating: 'Rotating slot',
  long: 'Long session',
}

type Part = { title: string; refs: string[]; minutes?: number; note?: string }

const REAL_SPEC = 'Use a real spec you are reviewing at work this week if there is one; otherwise this prompt.'

function ex(code: string, ...extra: string[]): Part {
  return { title: `${code} ${requireItem(code).title}`, refs: [code, ...extra] }
}

function firstPass(code: string): Part {
  return { ...ex(code, 'script-design'), note: `${REAL_SPEC} First pass: a 20-minute sketch.` }
}

function secondPass(code: string): Part {
  return { title: `${code} ${requireItem(code).title}, full answer`, refs: [code, 'script-design'], note: `${REAL_SPEC} Second pass: a full 45-minute answer, out loud.` }
}

function java(code: string): Part {
  return { ...ex(code, 'script-java'), minutes: 75 }
}

function ai(code: string): Part {
  return { ...ex(code, 'script-ai'), minutes: 60 }
}

function stories(...codes: string[]): Part {
  return { title: `Stories: ${codes.map((c) => requireItem(c).title).join('; ')}`, refs: [...codes, 'script-story'], minutes: 75 }
}

function mock(title: string, refs: string[], note?: string): Part {
  return { title, refs: ['script-mock', ...refs], minutes: 90, note }
}

const STUCK = 'stuck'

const CORE: Record<number, { code?: Part; design?: Part; rotating?: Part; long?: Part }> = {
  1: { code: ex('L1-1', STUCK), design: firstPass('D1'), rotating: java('T3-1') },
  2: { code: ex('L1-2', STUCK), design: firstPass('D2'), rotating: stories('S1', 'S2') },
  3: { code: ex('L1-3', STUCK), design: firstPass('D3'), rotating: ai('T5-1') },
  4: { code: ex('L2-1', STUCK), design: firstPass('D4'), rotating: mock('Mock: behavioral, using your first two stories', ['S1', 'S2']) },
  5: { code: ex('L2-2', STUCK), design: firstPass('D5'), rotating: java('T3-2') },
  6: { code: ex('L2-3', STUCK), design: firstPass('D6'), rotating: stories('S3', 'S4') },
  7: { code: ex('L2-4', STUCK), design: firstPass('D7'), rotating: ai('T5-2') },
  8: { code: ex('L2-5', STUCK), design: firstPass('D8'), rotating: mock('Mock: phase 1 exit check', [], 'An unseen level 2 exercise in 30 minutes, without AI, talking out loud.') },
  9: { code: ex('L3-1', STUCK), design: firstPass('D9'), rotating: java('T3-3') },
  10: { code: ex('L3-2', STUCK), design: firstPass('D10'), rotating: stories('S5', 'S6') },
  11: { code: ex('L3-3', STUCK), design: firstPass('D11'), rotating: ai('T5-3') },
  12: { code: ex('L3-4', STUCK), design: firstPass('D12'), rotating: mock('Mock: Java deep dive', ['T3-1', 'T3-2', 'T3-3'], 'Ask the interviewer to pick questions from these three topics.') },
  13: { code: ex('P1', STUCK), design: secondPass('D1'), rotating: { title: 'Quarterly check-in 1', refs: ['script-checkin'], minutes: 90 } },
  14: { code: ex('P2', STUCK), design: secondPass('D2'), rotating: stories('S7', 'S8') },
  15: { code: ex('P3', STUCK), design: secondPass('D3'), rotating: ai('T5-4') },
  16: { code: ex('P4', STUCK), design: secondPass('D4'), rotating: mock('Mock: phase 2 exit check', [], 'A 45-minute design round with a peer, on a prompt you have not seen.') },
  17: { code: ex('P5', STUCK), design: secondPass('D5'), rotating: java('T3-4') },
  18: { code: ex('P6', STUCK), design: secondPass('D6'), rotating: stories('S10', 'S11') },
  19: { code: ex('P7', STUCK), design: secondPass('D7'), rotating: ai('T5-5') },
  20: { long: { title: 'Full loop day 1', refs: ['script-fullloop', 'script-mock'], minutes: 180, note: 'Replaces this week\'s three sessions.' } },
  21: { code: ex('P8', STUCK), design: secondPass('D8'), rotating: java('T3-5') },
  22: { code: ex('P9', STUCK), design: secondPass('D9'), rotating: { title: 'Stories: rehearse all of them, timed', refs: ['script-story'], minutes: 75, note: '3 minutes each, with a timer. Then follow-ups on the two weakest.' } },
  23: { code: ex('P10', STUCK), design: secondPass('D10'), rotating: ai('T5-6') },
  24: { long: { title: 'Full loop day 2: phase 3 exit check', refs: ['script-fullloop', 'script-mock'], minutes: 180, note: 'Replaces this week\'s three sessions. Exit check: no round is a clear "no hire".' } },
  25: { code: { title: 'Redo your two hardest problems', refs: [STUCK], note: 'Pick them from your session notes. Solve from scratch, without looking.' }, design: secondPass('D11'), rotating: java('T3-6') },
  26: { long: { title: 'Quarterly check-in 2', refs: ['script-checkin'], minutes: 180, note: 'Replaces this week\'s three sessions.' } },
}

const MAINTENANCE_JAVA = ['T3-7', 'T3-8', 'T3-9', 'T3-10']
const MAINTENANCE_EXTRA: Part[] = [
  stories('S9'),
  ai('T5-7'),
  { title: 'Story: a new one from recent work', refs: ['script-story'], minutes: 60 },
  ai('T5-8'),
  { title: 'Story: a new one from recent work', refs: ['script-story'], minutes: 60 },
  { title: 'AI-native topic: your weakest one, again', refs: ['script-ai'], minutes: 60 },
]
const CHECKIN_WEEKS = [39, 52]

function maintenanceWeek(week: number): { code?: Part; design?: Part; rotating?: Part; long?: Part } {
  if (CHECKIN_WEEKS.includes(week)) {
    return { long: { title: 'Quarterly check-in', refs: ['script-checkin'], minutes: 180, note: 'Replaces this week\'s sessions.' } }
  }
  const design: Part = { title: 'Design drill on a real spec', refs: ['script-design'], note: 'Use a spec from work. No spec this week? Redo your weakest design prompt.' }
  const cycle = (week - 27) % 4
  const round = Math.floor((week - 27) / 4)
  if (cycle === 0) return { design, code: { title: 'Hand coding: a problem from your weakest pattern', refs: [STUCK], note: 'Pick a new problem of that pattern on LeetCode or NeetCode.' } }
  if (cycle === 1) {
    const topic = MAINTENANCE_JAVA[round]
    return { design, rotating: topic ? java(topic) : { title: 'Java topic: your lowest-scoring one, again', refs: ['script-java'], minutes: 75 } }
  }
  if (cycle === 2) return { design, code: { title: 'Hand coding: redo a level 2 or 3 exercise from memory', refs: ['L2-1', 'L2-2', 'L2-3', 'L2-4', 'L2-5', 'L3-1', 'L3-2', 'L3-3', 'L3-4'], note: 'Pick the one you remember least.' } }
  return { design, rotating: MAINTENANCE_EXTRA[round % MAINTENANCE_EXTRA.length] }
}

const DEFAULT_MINUTES: Record<Slot, number> = { code: 45, design: 45, rotating: 75, long: 180 }
const SLOT_ORDER: Slot[] = ['code', 'design', 'rotating', 'long']

function buildSessions(): Session[] {
  const sessions: Session[] = []
  for (let week = 1; week <= LAST_WEEK; week++) {
    const parts = week <= CORE_WEEKS ? CORE[week] : maintenanceWeek(week)
    for (const slot of SLOT_ORDER) {
      const part = parts[slot]
      if (!part) continue
      sessions.push({
        id: `w${String(week).padStart(2, '0')}-${slot}`,
        week,
        slot,
        title: part.title,
        refs: part.refs,
        minutes: part.minutes ?? DEFAULT_MINUTES[slot],
        note: part.note,
      })
    }
  }
  return sessions
}

export const SESSIONS: Session[] = buildSessions()
export const SESSIONS_BY_ID: Record<string, Session> = Object.fromEntries(SESSIONS.map((s) => [s.id, s]))

export function sessionsInWeek(week: number): Session[] {
  return SESSIONS.filter((s) => s.week === week)
}

export function phaseOf(week: number): Phase {
  return PHASES.find((p) => week >= p.from && week <= p.to) ?? PHASES[PHASES.length - 1]
}

function slotDay(slot: Slot, settings: Settings): number {
  if (slot === 'code') return settings.codeDay
  if (slot === 'design') return settings.designDay
  return settings.rotatingDay
}

export function slotTime(slot: Slot, settings: Settings): string {
  if (slot === 'code') return settings.codeTime
  if (slot === 'design') return settings.designTime
  return settings.rotatingTime
}

export function sessionDate(session: Session, settings: Settings): Date {
  const start = parseISODate(settings.startDate)
  const offset = (slotDay(session.slot, settings) - weekdayIndex(start) + 7) % 7
  return addDays(start, (session.week - 1) * 7 + offset)
}

export function weekStart(week: number, settings: Settings): Date {
  return addDays(parseISODate(settings.startDate), (week - 1) * 7)
}
