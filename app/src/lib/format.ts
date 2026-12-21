import { daysBetween, type IsoDate } from './dates'
/** Display helpers shared by the landing page and app screens. */

/** "1 day", "6 days", "2 months", "1 year". Short enough for a button. */
export function formatInterval(days: number): string {
  if (days < 60) return days === 1 ? '1 day' : `${days} days`
  if (days < 365) return `${Math.round(days / 30)} months`
  return '1 year'
}

/** When a problem is next due, relative to today: "Today", "Tomorrow", "In 3 days", "2 days overdue". */
export function formatDue(dueOn: IsoDate, today: IsoDate): string {
  const days = daysBetween(today, dueOn)
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days > 1) return `In ${days} days`
  return days === -1 ? '1 day overdue' : `${-days} days overdue`
}

const longDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

/** A calendar date as a readable local date, for tooltips and screen readers. */
export function formatDate(value: IsoDate): string {
  const [y, m, d] = value.split('-').map(Number) as [number, number, number]
  return longDate.format(new Date(y, m - 1, d))
}
