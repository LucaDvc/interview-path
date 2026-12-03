import { useSyncExternalStore } from 'react'
import type { Entry, StoreState } from './merge'
import { withDefaults, type Settings } from './settings'

const STORAGE_KEY = 'interview-path:v1'
export const SETTINGS_ID = 'settings'
export const GCAL_ID = 'gcal'

export interface Progress {
  done: boolean
  note: string
  doneAt?: string
}

function load(): StoreState {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')
    if (parsed && typeof parsed.entries === 'object' && Array.isArray(parsed.pending)) return parsed
  } catch {
    /* first run or unreadable storage: start empty */
  }
  return { entries: {}, pending: [] }
}

let state: StoreState = load()
const listeners = new Set<() => void>()
const changeListeners = new Set<() => void>()

function commit(next: StoreState, localChange: boolean) {
  state = next
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  listeners.forEach((listener) => listener())
  if (localChange) changeListeners.forEach((listener) => listener())
}

export function getState(): StoreState {
  return state
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function onLocalChange(listener: () => void): () => void {
  changeListeners.add(listener)
  return () => changeListeners.delete(listener)
}

export function setEntry(id: string, data: unknown) {
  const entry: Entry = { data, updatedAt: new Date().toISOString() }
  const pending = state.pending.includes(id) ? state.pending : [...state.pending, id]
  commit({ entries: { ...state.entries, [id]: entry }, pending }, true)
}

export function replaceState(next: StoreState) {
  commit(next, false)
}

export function markSynced(ids: string[], uploaded: Record<string, string>) {
  const pending = state.pending.filter((id) => !(ids.includes(id) && state.entries[id]?.updatedAt === uploaded[id]))
  commit({ ...state, pending }, false)
}

export function importEntries(entries: Record<string, Entry>) {
  commit({ entries, pending: Object.keys(entries) }, true)
}

export function useStore(): StoreState {
  return useSyncExternalStore(subscribe, getState)
}

export function progressOf(store: StoreState, id: string): Progress {
  const data = store.entries[id]?.data as Partial<Progress> | undefined
  return { done: Boolean(data?.done), note: data?.note ?? '', doneAt: data?.doneAt }
}

export function setProgress(id: string, progress: Progress) {
  setEntry(id, progress)
}

export function settingsOf(store: StoreState): Settings {
  return withDefaults(store.entries[SETTINGS_ID]?.data)
}

export function useSettings(): Settings {
  return settingsOf(useStore())
}
