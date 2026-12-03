const DAY_MS = 86_400_000

export function parseISODate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function toISODate(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date)
  result.setDate(result.getDate() + days)
  return result
}

function dayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS)
}

/** Monday = 0 ... Sunday = 6. */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

/** Week 1 is the seven days from the start date; days before it give 0 or less. */
export function weekNumber(start: Date, today: Date): number {
  return Math.floor((dayNumber(today) - dayNumber(start)) / 7) + 1
}

export function formatDay(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}
