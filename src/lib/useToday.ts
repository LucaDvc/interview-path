import { useState } from 'react'

/** The current date, read once when the screen opens so renders stay stable. */
export function useToday(): Date {
  const [today] = useState(() => new Date())
  return today
}
