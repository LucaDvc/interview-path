import { SESSIONS, SLOT_LABEL, type Session } from '../content/schedule'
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

function localStamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}T${pad(date.getHours())}${pad(date.getMinutes())}00`
}

export function sessionSummary(session: Session): string {
  return `Week ${session.week} · ${SLOT_LABEL[session.slot]}: ${session.title}`
}

export function sessionLink(session: Session, appUrl: string): string {
  return `${appUrl}#/session/${session.id}`
}

export function buildIcs(settings: Settings, appUrl: string, startOf: (session: Session) => Date, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//interview-path//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Interview path']
  for (const session of SESSIONS) {
    const start = startOf(session)
    const end = new Date(start.getTime() + session.minutes * 60_000)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${session.id}@interview-path`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${localStamp(start)}`,
      `DTEND:${localStamp(end)}`,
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
