import { useSyncExternalStore } from 'react'
import { supabase } from './supabase'
import { mergeRemote, type RemoteRow } from './merge'
import { getState, markSynced, onLocalChange, replaceState } from './store'

export type SyncStatus = 'not-configured' | 'signed-out' | 'syncing' | 'synced' | 'offline' | 'error'

export interface SyncInfo {
  status: SyncStatus
  email?: string
  lastSync?: string
  error?: string
}

const TABLE = 'progress'
const DEBOUNCE_MS = 1500

let info: SyncInfo = { status: supabase ? 'signed-out' : 'not-configured' }
const listeners = new Set<() => void>()

function setInfo(patch: Partial<SyncInfo>) {
  info = { ...info, ...patch }
  listeners.forEach((listener) => listener())
}

export function useSyncInfo(): SyncInfo {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    () => info,
  )
}

let running: Promise<void> | null = null
let again = false

export function syncNow(): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = runSync().finally(() => {
    running = null
    if (again) {
      again = false
      void syncNow()
    }
  })
  return running
}

async function runSync() {
  if (!supabase) return setInfo({ status: 'not-configured' })
  const { data: sessionData } = await supabase.auth.getSession()
  const session = sessionData.session
  if (!session) return setInfo({ status: 'signed-out', email: undefined })
  if (!navigator.onLine) return setInfo({ status: 'offline', email: session.user.email })
  setInfo({ status: 'syncing', email: session.user.email, error: undefined })
  try {
    const { data, error } = await supabase.from(TABLE).select('item_id, data, updated_at')
    if (error) throw error
    const merged = mergeRemote(getState(), (data ?? []) as RemoteRow[])
    replaceState(merged)
    if (merged.pending.length > 0) {
      const uploaded: Record<string, string> = {}
      const rows = merged.pending.map((id) => {
        const entry = merged.entries[id]
        uploaded[id] = entry.updatedAt
        return { user_id: session.user.id, item_id: id, data: entry.data, updated_at: entry.updatedAt }
      })
      const { error: upsertError } = await supabase.from(TABLE).upsert(rows, { onConflict: 'user_id,item_id' })
      if (upsertError) throw upsertError
      markSynced(merged.pending, uploaded)
    }
    setInfo({ status: 'synced', lastSync: new Date().toISOString() })
  } catch (error) {
    setInfo({ status: 'error', error: error instanceof Error ? error.message : String(error) })
  }
}

let timer: ReturnType<typeof setTimeout> | undefined

function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), DEBOUNCE_MS)
}

export function initSync() {
  if (!supabase) return
  onLocalChange(scheduleSync)
  supabase.auth.onAuthStateChange((event, session) => {
    setInfo({ email: session?.user.email })
    if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') void syncNow()
    if (event === 'SIGNED_OUT') setInfo({ status: 'signed-out' })
  })
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
}

function redirectUrl(): string {
  return window.location.origin + window.location.pathname
}

export async function sendSignInEmail(email: string) {
  if (!supabase) throw new Error('Sync is not configured')
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectUrl() } })
  if (error) throw error
}

export async function verifyCode(email: string, token: string) {
  if (!supabase) throw new Error('Sync is not configured')
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' })
  if (error) throw error
}

export async function signOut() {
  await supabase?.auth.signOut()
}
