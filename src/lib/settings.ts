export interface Settings {
  startDate: string
  codeDay: number
  designDay: number
  rotatingDay: number
  codeTime: string
  designTime: string
  rotatingTime: string
  remindMinutes: number
}

export const DEFAULT_SETTINGS: Settings = {
  startDate: '2026-12-07',
  codeDay: 1,
  designDay: 3,
  rotatingDay: 5,
  codeTime: '19:00',
  designTime: '19:00',
  rotatingTime: '10:00',
  remindMinutes: 15,
}

export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export function withDefaults(value: unknown): Settings {
  return { ...DEFAULT_SETTINGS, ...(typeof value === 'object' && value ? value : {}) }
}
