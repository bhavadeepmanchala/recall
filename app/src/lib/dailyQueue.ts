/**
 * Pure daily review queue calculation shared by Today and the sidebar shell summary.
 * Never mutates input problems or their underlying `dueOn` dates.
 */
import type { Problem, ReviewLog } from '../data/repository'
import { daysBetween, type IsoDate } from './dates'
import { reviewDay } from './stats'

export interface DailyQueueResult {
  /** All problems with `dueOn <= today`, earliest `dueOn` first then title. */
  allDue: Problem[]
  /** Problems shown today after applying the remaining daily review cap. */
  queue: Problem[]
  /** Due problems overflowing to tomorrow (`allDue.length - queue.length`). */
  waitingCount: number
  /** Remaining reviews allowed today, or `null` when unlimited. */
  remainingCapacity: number | null
  /** Overdue problems (`dueOn < today`) within the visible `queue`. */
  overdueCount: number
  /** True when capped at zero remaining capacity with at least one waiting problem. */
  limitReached: boolean
  /** Days until next review: `1` (tomorrow) when `limitReached`, else earliest upcoming diff or `null`. */
  nextDueIn: number | null
}

/** Counts how many reviews happened on the given local calendar date. */
export function countReviewsOnDay(reviews: readonly ReviewLog[], day: IsoDate): number {
  let count = 0
  for (const review of reviews) {
    if (reviewDay(review) === day) count += 1
  }
  return count
}

function compareByDueThenTitle(a: Problem, b: Problem): number {
  return a.dueOn.localeCompare(b.dueOn) || a.title.localeCompare(b.title)
}

/**
 * Computes today's review queue without altering underlying `dueOn` dates.
 * Prioritizes overdue and earliest-due problems, using title as tie-breaker.
 */
export function buildDailyQueue(
  problems: readonly Problem[],
  reviewedToday: number,
  today: IsoDate,
  dailyLimit: number | null,
): DailyQueueResult {
  const safeReviewed = Math.max(0, reviewedToday)
  const allDue = problems.filter((problem) => problem.dueOn <= today).sort(compareByDueThenTitle)

  const remainingCapacity = dailyLimit === null ? null : Math.max(0, dailyLimit - safeReviewed)
  const queue = remainingCapacity === null ? allDue : allDue.slice(0, remainingCapacity)
  const waitingCount = allDue.length - queue.length
  const overdueCount = queue.filter((problem) => problem.dueOn < today).length
  const limitReached = dailyLimit !== null && remainingCapacity === 0 && waitingCount > 0

  let nextDueIn: number | null
  if (limitReached) {
    nextDueIn = 1
  } else {
    const earliestUpcoming = problems.filter((problem) => problem.dueOn > today).sort(compareByDueThenTitle)[0]
    nextDueIn = earliestUpcoming ? daysBetween(today, earliestUpcoming.dueOn) : null
  }

  return {
    allDue,
    queue,
    waitingCount,
    remainingCapacity,
    overdueCount,
    limitReached,
    nextDueIn,
  }
}
