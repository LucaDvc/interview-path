export type SessionKind =
  | 'exercise'
  | 'patterns'
  | 'design-first'
  | 'design-second'
  | 'java'
  | 'ai'
  | 'stories'
  | 'story-new'
  | 'rehearse'
  | 'mock'
  | 'fullloop'
  | 'checkin'

export interface Cue {
  atMinute: number
  text: string
}

export interface Step {
  title: string
  minutes: number
  detail?: string
  cues?: Cue[]
}

const STUCK_CUES: Cue[] = [
  { atMinute: 15, text: 'Still stuck? Name the pattern.' },
  { atMinute: 20, text: 'One hint only, no code.' },
  { atMinute: 30, text: 'Learn the approach in words, then write it yourself.' },
]

const DESIGN_ORDER = 'Requirements, rough numbers, API, data model, boxes and arrows, one deep dive, failure modes, trade-offs.'

export const STEPS: Record<SessionKind, Step[]> = {
  exercise: [
    { title: 'Read it and say it back', minutes: 5, detail: 'Restate the task in your own words. Work a tiny example on paper.' },
    { title: 'Solve it, AI off, out loud', minutes: 35, detail: 'Write the simplest version that works first, then the tests.', cues: STUCK_CUES },
    { title: 'Write the note', minutes: 5, detail: 'What blocked you: the idea, the pattern, the syntax or the edge cases.' },
  ],
  patterns: [
    { title: 'Problem 1, AI off', minutes: 20, detail: 'Say why the pattern applies before you code.' },
    { title: 'Problem 2, AI off', minutes: 20, detail: 'Say why the pattern applies before you code.' },
    { title: 'Write the note', minutes: 5, detail: 'For each problem: the pattern, the time and memory cost, the mistake you made.' },
  ],
  'design-first': [
    { title: 'Read the prompt only', minutes: 5, detail: 'Not the AI design, not the "covers" list.' },
    { title: 'Sketch on paper', minutes: 20, detail: DESIGN_ORDER },
    { title: 'Compare', minutes: 15, detail: 'Open the "covers" list or the AI spec. Note what you missed and what you would push back on.' },
    { title: 'Write the lesson', minutes: 5, detail: 'One line in the notes.' },
  ],
  'design-second': [
    { title: 'Read the prompt only', minutes: 2 },
    { title: 'Full answer, out loud', minutes: 45, detail: DESIGN_ORDER },
    { title: 'Compare', minutes: 10, detail: 'Open the "covers" list or the AI spec. Note every difference.' },
    { title: 'Write the lesson', minutes: 3, detail: 'One line in the notes.' },
  ],
  java: [
    { title: 'Explain it with no notes, recorded', minutes: 10, detail: 'As if to an interviewer. Record it on your phone.' },
    { title: 'List where you hesitated', minutes: 5 },
    { title: 'Read the official docs', minutes: 35, detail: 'Spring reference, JDK docs, the JEP page. Find a real case in code you know.' },
    { title: 'Explain it again, recorded', minutes: 10, detail: 'Compare the two recordings.' },
    { title: 'Answer the flashcards', minutes: 15, detail: "Write a one-line answer to each of the topic's questions. They come back in your reviews." },
  ],
  ai: [
    { title: 'Write a one-page answer', minutes: 30, detail: '"How do you think about this?", with one real example.' },
    { title: 'Make it a 3-minute spoken answer', minutes: 15 },
    { title: 'AI interviewer pushes back', minutes: 15, detail: 'Use the mock interview prompt.' },
  ],
  stories: [
    { title: 'Story 1: gather the facts', minutes: 10, detail: 'Tickets, pull requests, dates, numbers.' },
    { title: 'Story 1: write it', minutes: 20, detail: 'In the story bank: situation, what you did, result with a number, what you would change.' },
    { title: 'Story 2: gather the facts', minutes: 10 },
    { title: 'Story 2: write it', minutes: 20 },
    { title: 'Tell both, 3 minutes each', minutes: 15, detail: 'Use the rehearsal timer in the story bank. Cut what does not fit.' },
  ],
  'story-new': [
    { title: 'Gather the facts', minutes: 15, detail: 'Tickets, pull requests, dates, numbers.' },
    { title: 'Write it in the story bank', minutes: 30, detail: 'Add a story, then fill in the four parts.' },
    { title: 'Tell it, 3 minutes', minutes: 15, detail: 'Rehearse it twice. Cut what does not fit.' },
  ],
  rehearse: [
    { title: 'Tell every story, 3 minutes each', minutes: 45, detail: 'Use the rehearsal timer in the story bank and rate each one.' },
    { title: 'Follow-ups on the two weakest', minutes: 20, detail: 'Have an AI interviewer dig in with the mock interview prompt.' },
    { title: 'Write the note', minutes: 10 },
  ],
  mock: [
    { title: 'Set up the interviewer', minutes: 5, detail: 'Paste the mock interview prompt. Do not read the problem yet.' },
    { title: 'The round', minutes: 45, detail: 'No notes. Talk through everything.' },
    { title: 'Ask for the grade', minutes: 10, detail: 'Hire or no hire, and the three things that decided it.' },
    { title: 'Write the note', minutes: 10 },
  ],
  fullloop: [
    { title: 'Coding round, AI off', minutes: 45 },
    { title: 'Break', minutes: 10 },
    { title: 'System design round', minutes: 45 },
    { title: 'Break', minutes: 10 },
    { title: 'Java deep dive', minutes: 30 },
    { title: 'Break', minutes: 10 },
    { title: 'Behavioral round', minutes: 30, detail: 'Use your stories.' },
    { title: 'Write the note', minutes: 20, detail: 'The weakest round, and what to change in the next four weeks.' },
  ],
  checkin: [
    { title: 'Two unseen medium problems, AI off', minutes: 90, detail: '45 minutes each.' },
    { title: 'One unseen design prompt, out loud', minutes: 45 },
    { title: 'Three stories, with follow-ups', minutes: 15 },
    { title: 'Three Java topics, no notes', minutes: 15, detail: 'Use your flashcards.' },
    { title: 'Read current job posts', minutes: 20, detail: 'Five per role. What changed: format, AI allowed, skills.' },
    { title: 'Decide next quarter', minutes: 10, detail: 'Which track gets more time.' },
  ],
}

export function totalMinutes(kind: SessionKind): number {
  return STEPS[kind].reduce((sum, step) => sum + step.minutes, 0)
}
