const RUN_KEY = 'interview-path:run'

/** A session in progress on this device. Kept locally only: a run belongs to the device you are using. */
export interface RunState {
  sessionId: string
  step: number
  startedAt: number
  pausedAt?: number
  pausedMs: number
}

export function savedRun(): RunState | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(RUN_KEY) ?? '') as RunState
    return typeof value?.sessionId === 'string' ? value : undefined
  } catch {
    return undefined
  }
}

export function saveRun(run: RunState) {
  localStorage.setItem(RUN_KEY, JSON.stringify(run))
}

export function clearRun() {
  localStorage.removeItem(RUN_KEY)
}

export function freshRun(sessionId: string, now: number): RunState {
  return { sessionId, step: 0, startedAt: now, pausedMs: 0 }
}

export function elapsedMs(run: RunState, now: number): number {
  return (run.pausedAt ?? now) - run.startedAt - run.pausedMs
}

export function atStep(run: RunState, step: number, now: number): RunState {
  return { ...run, step, startedAt: now, pausedMs: 0, pausedAt: run.pausedAt === undefined ? undefined : now }
}

export function togglePause(run: RunState, now: number): RunState {
  if (run.pausedAt === undefined) return { ...run, pausedAt: now }
  return { ...run, pausedAt: undefined, pausedMs: run.pausedMs + (now - run.pausedAt) }
}
