import { getDay, nextSaturday, differenceInSeconds } from 'date-fns'

/**
 * Returns true if the current day is Saturday or Sunday (UTC).
 * For production, consider using the user's local timezone.
 */
export function isWeekend(date: Date = new Date()): boolean {
  const day = getDay(date)
  return day === 0 || day === 6 // 0 = Sunday, 6 = Saturday
}

/**
 * Returns seconds until next Saturday 00:00:00 UTC.
 */
export function secondsUntilWeekend(date: Date = new Date()): number {
  if (isWeekend(date)) return 0
  const sat = nextSaturday(date)
  sat.setUTCHours(0, 0, 0, 0)
  return Math.max(0, differenceInSeconds(sat, date))
}

/**
 * Formats seconds into "Xd Xh Xm" string.
 */
export function formatCountdown(seconds: number): string {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  if (d > 0) return `${d}d ${h}h ${m}m`
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

/**
 * Returns the weekend window label (used in status badge).
 */
export function getWeekendStatus(date: Date = new Date()): 'open' | 'closed' {
  return isWeekend(date) ? 'open' : 'closed'
}
