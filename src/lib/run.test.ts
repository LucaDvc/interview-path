import { describe, expect, it } from 'vitest'
import { atStep, elapsedMs, freshRun, togglePause } from './run'

describe('session run timer', () => {
  it('does not count paused time', () => {
    let run = freshRun('w01-code', 0)
    run = togglePause(run, 60_000)
    expect(elapsedMs(run, 300_000)).toBe(60_000)
    run = togglePause(run, 300_000)
    expect(elapsedMs(run, 330_000)).toBe(90_000)
  })

  it('restarts the clock on a new step and keeps a pause in place', () => {
    const paused = togglePause(freshRun('w01-code', 0), 10_000)
    const next = atStep(paused, 1, 20_000)
    expect(next.step).toBe(1)
    expect(elapsedMs(next, 50_000)).toBe(0)
  })
})
