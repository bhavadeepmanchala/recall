/**
 * Calendar-date helpers. Dates are plain `YYYY-MM-DD` strings in the user's
 * local calendar, never UTC timestamps, so "today" means the user's today.
 */

export type IsoDate = string

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
const MS_PER_DAY = 86_400_000

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

/** The user's local calendar date for the given moment (defaults to now). */
export function toLocalIsoDate(moment: Date = new Date()): IsoDate {
  return `${pad(moment.getFullYear(), 4)}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`
}

export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value)
  if (!match) return false
  const [, y, m, d] = match.map(Number) as [number, number, number, number]
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** Day number since 1970-01-01 for a calendar date. Pure calendar maths, no time zones. */
function toDayNumber(value: IsoDate): number {
  if (!isIsoDate(value)) throw new Error(`Expected a date like 2026-01-31, got "${value}".`)
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  return Date.UTC(y, m - 1, d) / MS_PER_DAY
}

function fromDayNumber(day: number): IsoDate {
  const date = new Date(day * MS_PER_DAY)
  return `${pad(date.getUTCFullYear(), 4)}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`
}

/** Adds whole calendar days to a date. */
export function addDays(value: IsoDate, days: number): IsoDate {
  if (!Number.isInteger(days)) throw new Error(`Days must be a whole number, got ${days}.`)
  return fromDayNumber(toDayNumber(value) + days)
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return toDayNumber(to) - toDayNumber(from)
}
