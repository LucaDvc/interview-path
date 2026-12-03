import { SESSIONS, SLOT_LABEL, sessionDate, slotTime, type Session } from '../content/schedule'
import type { Settings } from './settings'

export function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
}

/** Folds a content line to 75 octets, as RFC 5545 requires. */
export function foldLine(line: string): string {
  const encoder = new TextEncoder()
  const parts: string[] = []
  let current = ''
  for (const char of line) {
    const limit = parts.length === 0 ? 75 : 74
    if (encoder.encode(current + char).length > limit) {
      parts.push(current)
      current = char
    } else {
      current += char
    }
  }
  parts.push(current)
  return parts.join('\r\n ')
}

function localStamp(date: Date, time: string): string {
  const [h, m] = time.split(':')
  const y = date.getFullYear()
  const mo = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}${mo}${d}T${h.padStart(2, '0')}${m.padStart(2, '0')}00`
}

function endStamp(date: Date, time: string, minutes: number): string {
  const [h, m] = time.split(':').map(Number)
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h, m + minutes)
  return localStamp(end, `${end.getHours()}:${end.getMinutes()}`)
}

export function sessionSummary(session: Session): string {
  return `Week ${session.week} · ${SLOT_LABEL[session.slot]}: ${session.title}`
}

export function sessionLink(session: Session, appUrl: string): string {
  return `${appUrl}#/session/${session.id}`
}

export function buildIcs(settings: Settings, appUrl: string, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//interview-path//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Interview path']
  for (const session of SESSIONS) {
    const date = sessionDate(session, settings)
    const time = slotTime(session.slot, settings)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${session.id}@interview-path`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${localStamp(date, time)}`,
      `DTEND:${endStamp(date, time, session.minutes)}`,
      `SUMMARY:${escapeText(sessionSummary(session))}`,
      `DESCRIPTION:${escapeText(`${session.note ? `${session.note}\n` : ''}Open: ${sessionLink(session, appUrl)}`)}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(session.title)}`,
      `TRIGGER:-PT${settings.remindMinutes}M`,
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(foldLine).join('\r\n') + '\r\n'
}
