import { describe, expect, it } from 'vitest'
import { buildCurve, REVIEW_DAYS, reviewTip } from './curve'

const frame = { width: 800, height: 320, padding: { top: 40, right: 40, bottom: 40, left: 40 } }

describe('buildCurve', () => {
  const curve = buildCurve(frame)

  it('computes review days from the scheduler and places marks at 100%', () => {
    expect(REVIEW_DAYS).toEqual([2, 7, 20, 53])
    expect(curve.reviews.map((r) => r.day)).toEqual([...REVIEW_DAYS])
    for (const review of curve.reviews) expect(review.y).toBe(curve.topY)
  })

  it('orders review lengths along the path and stays inside the total length', () => {
    let previous = 0
    for (const review of curve.reviews) {
      expect(review.lengthBefore).toBeGreaterThan(previous)
      expect(review.lengthAfter).toBeGreaterThan(review.lengthBefore)
      previous = review.lengthAfter
    }
    expect(curve.totalLength).toBeGreaterThan(previous)
  })

  it('decays more slowly after each review', () => {
    const drops = curve.reviews.map((r) => r.lengthAfter - r.lengthBefore)
    expect(drops.at(-1)).toBeLessThan(drops[0] ?? 0)
    expect(curve.end.y).toBeLessThan(curve.baselineEnd.y)
  })

  it('stays inside the frame', () => {
    const numbers = (curve.path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number)
    expect(numbers.length).toBeGreaterThan(100)
    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(0)
      expect(n).toBeLessThanOrEqual(frame.width)
    }
    expect(curve.bottomY).toBe(frame.height - frame.padding.bottom)
  })
})

describe('buildCurve guides', () => {
  const curve = buildCurve(frame)

  it('puts the halfway line between the top and bottom lines', () => {
    expect(curve.midY).toBeCloseTo((curve.topY + curve.bottomY) / 2)
    expect(curve.yForMemory(1)).toBe(curve.topY)
    expect(curve.xForDay(REVIEW_DAYS[0] ?? 2)).toBeCloseTo(curve.reviews[0]?.x ?? Number.NaN)
  })

  it('closes the area between the reviewed curve and the baseline', () => {
    expect(curve.savedArea.startsWith('M')).toBe(true)
    expect(curve.savedArea.endsWith('Z')).toBe(true)
  })
})

describe('reviewTip', () => {
  const { reviews } = buildCurve(frame)

  it('names the review, its day and the scheduler-computed gap to the next one', () => {
    expect(reviewTip(reviews, 0)).toBe('Review 1 on day 2. Next gap: 5 days.')
    expect(reviewTip(reviews, 1)).toBe('Review 2 on day 7. Next gap: 13 days.')
    expect(reviewTip(reviews, 3)).toBe('Review 4 on day 53. Next gap: 83 days.')
  })
})
