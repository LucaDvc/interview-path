import { describe, expect, it } from 'vitest'
import { mergeRemote } from './merge'

const entry = (updatedAt: string, done = true) => ({ data: { done }, updatedAt })

describe('mergeRemote', () => {
  it('takes the server copy when it is newer and clears the pending flag', () => {
    const merged = mergeRemote(
      { entries: { a: entry('2026-12-01T10:00:00.000Z', false) }, pending: ['a'] },
      [{ item_id: 'a', data: { done: true }, updated_at: '2026-12-02T10:00:00+00:00' }],
    )
    expect(merged.entries.a.data).toEqual({ done: true })
    expect(merged.pending).toEqual([])
  })

  it('keeps the local copy when it is newer and marks it for upload', () => {
    const merged = mergeRemote(
      { entries: { a: entry('2026-12-03T10:00:00.000Z') }, pending: [] },
      [{ item_id: 'a', data: { done: false }, updated_at: '2026-12-02T10:00:00+00:00' }],
    )
    expect(merged.entries.a.data).toEqual({ done: true })
    expect(merged.pending).toEqual(['a'])
  })

  it('compares times, not strings, across time zone formats', () => {
    const merged = mergeRemote(
      { entries: { a: entry('2026-12-02T10:00:00.000Z') }, pending: [] },
      [{ item_id: 'a', data: { done: true }, updated_at: '2026-12-02T12:00:00+02:00' }],
    )
    expect(merged.pending).toEqual([])
  })

  it('uploads local items the server has never seen and adds server-only items', () => {
    const merged = mergeRemote(
      { entries: { local: entry('2026-12-01T10:00:00.000Z') }, pending: [] },
      [{ item_id: 'remote', data: { done: true }, updated_at: '2026-12-01T10:00:00+00:00' }],
    )
    expect(Object.keys(merged.entries).sort()).toEqual(['local', 'remote'])
    expect(merged.pending).toEqual(['local'])
  })
})
