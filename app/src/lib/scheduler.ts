/**
 * Spaced-repetition scheduling (a simple SM-2 variant). See docs/PRD.md.
 * Both functions are pure: same input, same output, no clock reads.
 */
import { addDays, type IsoDate } from './dates'

export type Rating = 1 | 2 | 3 | 4 // Again, Hard, Good, Easy
export type Confidence = 'struggled' | 'okay' | 'smooth'

export interface ScheduleState {
  reps: number
  intervalDays: number
  ease: number
  dueOn: IsoDate
}

export const RATING_LABELS: Record<Rating, string> = {
  1: 'Again',
  2: 'Hard',
  3: 'Good',
  4: 'Easy',
}

export const MIN_EASE = 1.3
export const MAX_INTERVAL_DAYS = 365

const FIRST_REVIEW: Record<Confidence, { intervalDays: number; ease: number }> = {
  struggled: { intervalDays: 1, ease: 2.3 },
  okay: { intervalDays: 2, ease: 2.5 },
  smooth: { intervalDays: 4, ease: 2.6 },
}

/** Ease is stored with two decimals (numeric(3,2) in the database). */
function toHundredths(ease: number): number {
  return Math.round(ease * 100)
}

function clampInterval(days: number): number {
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, days))
}

/** Schedule for a problem that has just been logged. */
export function initialSchedule(confidence: Confidence, solvedOn: IsoDate): ScheduleState {
  const first = FIRST_REVIEW[confidence]
  return {
    reps: 0,
    intervalDays: first.intervalDays,
    ease: first.ease,
    dueOn: addDays(solvedOn, first.intervalDays),
  }
}

/** Next schedule after reviewing a problem on `reviewedOn` with `rating`. */
export function applyReview(
  state: Omit<ScheduleState, 'dueOn'>,
  rating: Rating,
  reviewedOn: IsoDate,
): ScheduleState {
  // Integer hundredths keep the maths exact, so 5 x 2.3 is 11.5 and rounds to 12.
  const ease = toHundredths(state.ease)
  const interval = clampInterval(Math.round(state.intervalDays))
  let reps: number
  let nextInterval: number
  let nextEase: number

  switch (rating) {
    case 1:
      reps = 0
      nextInterval = 1
      nextEase = ease - 20
      break
    case 2:
      reps = state.reps + 1
      nextInterval = Math.round((interval * 12) / 10)
      nextEase = ease - 15
      break
    case 3:
      reps = state.reps + 1
      nextInterval = Math.round((interval * ease) / 100)
      nextEase = ease
      break
    case 4:
      reps = state.reps + 1
      nextInterval = Math.round((interval * ease * 13) / 1000)
      nextEase = ease + 15
      break
    default: {
      const unknown: never = rating
      throw new Error(`Unknown rating: ${String(unknown)}`)
    }
  }

  const intervalDays = clampInterval(nextInterval)
  return {
    reps,
    intervalDays,
    ease: Math.max(toHundredths(MIN_EASE), nextEase) / 100,
    dueOn: addDays(reviewedOn, intervalDays),
  }
}

export const RATINGS: readonly Rating[] = [1, 2, 3, 4]

/** The interval each rating would give, for previews on the rating buttons. */
export function previewIntervals(state: Omit<ScheduleState, 'dueOn'>): Record<Rating, number> {
  // The review date doesn't change the interval, so any valid date works here.
  const on = '2000-01-01'
  return {
    1: applyReview(state, 1, on).intervalDays,
    2: applyReview(state, 2, on).intervalDays,
    3: applyReview(state, 3, on).intervalDays,
    4: applyReview(state, 4, on).intervalDays,
  }
}
