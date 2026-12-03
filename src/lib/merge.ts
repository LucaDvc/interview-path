export interface Entry {
  data: unknown
  updatedAt: string
}

export interface StoreState {
  entries: Record<string, Entry>
  pending: string[]
}

export interface RemoteRow {
  item_id: string
  data: unknown
  updated_at: string
}

/** Newest write wins per item; local items newer than the server's copy stay pending for upload. */
export function mergeRemote(local: StoreState, remote: RemoteRow[]): StoreState {
  const entries = { ...local.entries }
  const pending = new Set(local.pending)
  const seen = new Set<string>()
  for (const row of remote) {
    seen.add(row.item_id)
    const mine = entries[row.item_id]
    const remoteTime = Date.parse(row.updated_at)
    const localTime = mine ? Date.parse(mine.updatedAt) : -Infinity
    if (remoteTime > localTime) {
      entries[row.item_id] = { data: row.data, updatedAt: new Date(remoteTime).toISOString() }
      pending.delete(row.item_id)
    } else if (localTime > remoteTime) {
      pending.add(row.item_id)
    } else {
      pending.delete(row.item_id)
    }
  }
  for (const id of Object.keys(entries)) {
    if (!seen.has(id)) pending.add(id)
  }
  return { entries, pending: [...pending].sort() }
}
