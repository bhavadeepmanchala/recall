/**
 * Shared forgetting-curve geometry computed directly from the real SM-2-style
 * scheduler in `lib/scheduler.ts` (start "okay", rate Good each time -> reviews
 * on days 2, 7, 20, 53). Zero hardcoded review days.
 */
import { addDays, daysBetween } from './dates'
import { applyReview, initialSchedule } from './scheduler'

export interface Point {
  x: number
  y: number
}

export interface CurveFrame {
  width: number
  height: number
  padding: { top: number; right: number; bottom: number; left: number }
}

export interface SchedulerReviewStep {
  step: number
  day: number
  intervalAfter: number
}

export interface ReviewMark {
  step: number
  day: number
  intervalAfter: number
  x: number
  /** Top of the jump, where the review dot lands. */
  y: number
  /** Path length from the start to the bottom of the jump. */
  lengthBefore: number
  /** Path length from the start to the top of the jump. */
  lengthAfter: number
}

export interface CurveModel {
  path: string
  totalLength: number
  reviews: ReviewMark[]
  /** The same memory with no reviews at all, for contrast. */
  baselinePath: string
  baselineLength: number
  end: Point
  baselineEnd: Point
  /** y of the "fully remembered" line, the halfway line and the "forgotten" line. */
  topY: number
  midY: number
  bottomY: number
  /** Closed shape between the reviewed curve and the no-review baseline. */
  savedArea: string
  /** Chart position of a day and of a memory level (0 to 1). */
  xForDay: (day: number) => number
  yForMemory: (memory: number) => number
  /** Path length reached at a given simulated day (for scrubbed draw). */
  lengthAtDay: (day: number) => number
  /** Instantaneous retention (0 to 1) at a given simulated day. */
  retentionAt: (day: number) => number
}

const START_DATE = '2026-01-01'
export const TOTAL_DAYS = 55
const FIRST_STABILITY = 1.6
const SAMPLES_PER_SEGMENT = 40
const TIME_EXPONENT = 0.65

export function computeSchedulerTimeline(): { firstInterval: number; reviews: readonly SchedulerReviewStep[] } {
  const first = initialSchedule('okay', START_DATE)
  let state = first
  const reviews: SchedulerReviewStep[] = []
  let day = daysBetween(START_DATE, state.dueOn)

  while (day <= TOTAL_DAYS) {
    state = applyReview(state, 3, addDays(START_DATE, day))
    reviews.push({ step: reviews.length + 1, day, intervalAfter: state.intervalDays })
    day += state.intervalDays
  }

  return { firstInterval: first.intervalDays, reviews }
}

const TIMELINE = computeSchedulerTimeline()
export const FIRST_INTERVAL_DAYS = TIMELINE.firstInterval
export const SCHEDULER_REVIEWS: readonly SchedulerReviewStep[] = TIMELINE.reviews
export const REVIEW_DAYS: readonly number[] = TIMELINE.reviews.map((r) => r.day)

function segmentStability(segmentIndex: number): number {
  if (segmentIndex === 0) return FIRST_STABILITY
  const prev = SCHEDULER_REVIEWS[segmentIndex - 1]
  // Keep the Day 53->55 tail at ~98% retention to match the Chapter 1 model readout.
  if (segmentIndex >= SCHEDULER_REVIEWS.length) return (prev?.intervalAfter ?? 83) * 1.35
  // Scale stability faster than interval length so each subsequent drop is visibly gentler.
  return (prev?.intervalAfter ?? 4) * (0.75 + segmentIndex * 0.48)
}

function retention(daysSinceReview: number, stability: number): number {
  return Math.exp(-daysSinceReview / stability)
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

function toPath(points: { x: number; y: number }[]): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
}

function lengthOf(points: Point[]): number {
  let total = 0
  points.reduce((previous, point) => {
    total += distance(previous, point)
    return point
  })
  return total
}

export function buildCurve(frame: CurveFrame): CurveModel {
  const { width, height, padding } = frame
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const x = (day: number) => padding.left + (day / TOTAL_DAYS) ** TIME_EXPONENT * plotWidth
  const y = (memory: number) => padding.top + (1 - memory) * plotHeight

  const points: (Point & { day: number })[] = []
  const reviews: ReviewMark[] = []
  let length = 0
  const push = (point: Point & { day: number }) => {
    const previous = points[points.length - 1]
    if (previous) length += distance(previous, point)
    points.push(point)
  }

  const starts = [0, ...REVIEW_DAYS]
  starts.forEach((start, index) => {
    const stepMeta = SCHEDULER_REVIEWS[index]
    const end = stepMeta?.day ?? TOTAL_DAYS
    const stability = segmentStability(index)
    for (let s = 0; s <= SAMPLES_PER_SEGMENT; s += 1) {
      const day = start + ((end - start) * s) / SAMPLES_PER_SEGMENT
      push({ x: x(day), y: y(retention(day - start, stability)), day })
    }
    if (stepMeta) {
      const lengthBefore = length
      push({ x: x(end), y: y(1), day: end })
      reviews.push({
        step: stepMeta.step,
        day: end,
        intervalAfter: stepMeta.intervalAfter,
        x: x(end),
        y: y(1),
        lengthBefore,
        lengthAfter: length,
      })
    }
  })

  const baseline: Point[] = []
  for (let s = 0; s <= SAMPLES_PER_SEGMENT * 2; s += 1) {
    const day = (TOTAL_DAYS * s) / (SAMPLES_PER_SEGMENT * 2)
    baseline.push({ x: x(day), y: y(retention(day, FIRST_STABILITY)) })
  }

  const boundaries = [0, ...REVIEW_DAYS, TOTAL_DAYS]

  const lengthAtDay = (targetDay: number): number => {
    if (targetDay <= 0) return 0
    if (targetDay >= TOTAL_DAYS) return length
    let walked = 0
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]
      const b = points[i]
      if (!a || !b) continue
      const segLen = distance(a, b)
      if (b.day >= targetDay) {
        const span = b.day - a.day
        const frac = span > 0 ? Math.max(0, Math.min(1, (targetDay - a.day) / span)) : 1
        return walked + segLen * frac
      }
      walked += segLen
    }
    return length
  }

  const retentionAt = (targetDay: number): number => {
    for (let seg = 0; seg < boundaries.length - 1; seg += 1) {
      const startDay = boundaries[seg] ?? 0
      const endDay = boundaries[seg + 1] ?? TOTAL_DAYS
      if (targetDay <= endDay || seg === boundaries.length - 2) {
        return retention(Math.max(0, targetDay - startDay), segmentStability(seg))
      }
    }
    return 1
  }

  return {
    path: toPath(points),
    totalLength: length,
    reviews,
    baselinePath: toPath(baseline),
    baselineLength: lengthOf(baseline),
    end: points.at(-1) ?? { x: 0, y: 0 },
    baselineEnd: baseline.at(-1) ?? { x: 0, y: 0 },
    topY: y(1),
    midY: y(0.5),
    bottomY: y(0),
    savedArea: `${toPath([...points, ...baseline.toReversed()])} Z`,
    xForDay: x,
    yForMemory: y,
    lengthAtDay,
    retentionAt,
  }
}

/** Tooltip text for a review dot: "Review 2 on day 7. Next gap: 13 days." */
export function reviewTip(reviews: ReviewMark[], index: number): string {
  const review = reviews[index]
  if (!review) return ''
  return `Review ${review.step} on day ${review.day}. Next gap: ${review.intervalAfter} days.`
}
