import type { Session } from '../content/schedule'
import { refreshEvent } from './calendar'
import { updateProgress } from './store'

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/** Moves a session to another day and keeps its Google Calendar event in step. Returns a message for the user. */
export async function moveSession(session: Session, movedTo: string | undefined): Promise<string> {
  updateProgress(session.id, { movedTo })
  try {
    const updated = await refreshEvent(session)
    return updated ? 'Moved, and updated in Google Calendar.' : 'Moved.'
  } catch (error) {
    return `Moved here, but Google Calendar was not updated: ${errorText(error)}`
  }
}
