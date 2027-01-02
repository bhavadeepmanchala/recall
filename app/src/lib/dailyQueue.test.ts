import { describe, expect, it } from 'vitest'
import type { Problem, Rating, ReviewLog } from '../data/repository'
import { buildDailyQueue, countReviewsOnDay } from './dailyQueue'

const TODAY = '2026-03-10'

function problem(id: string, title: string, dueOn: string): Problem {
  return {
    id,
    title,
    platform: 'leetcode',
    topic: 'arrays',
    difficulty: 'medium',
    solvedOn: '2026-01-01',
    reps: 1,
    intervalDays: 3,
    ease: 2.5,
    dueOn,
  }
}

function review(id: string, day: string, hour = 20, rating: Rating = 3): ReviewLog {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return {
    id,
    problemId: 'p1',
    rating,
    intervalAfter: 3,
    reviewedAt: new Date(y, m - 1, d, hour).toISOString(),
  }
}

describe('countReviewsOnDay', () => {
  it('counts only reviews on the matching local calendar day', () => {
    // 00:30 local on 10 March in Asia/Kolkata is still 9 March in UTC.
    const logs = [review('r1', '2026-03-09', 23), review('r2', TODAY, 0), review('r3', TODAY, 19), review('r4', '2026-03-11', 8)]
    expect(countReviewsOnDay(logs, TODAY)).toBe(2)
    expect(countReviewsOnDay([], TODAY)).toBe(0)
  })
})

describe('buildDailyQueue', () => {
  const sample = () => [
    problem('u2', 'Zebra Upcoming', '2026-03-15'),
    problem('d3', 'Gamma Today', TODAY),
    problem('o2', 'Coin Change', '2026-03-09'),
    problem('d1', 'Alpha Today', TODAY),
    problem('o1', 'Two Sum', '2026-03-08'),
    problem('u1', 'Tomorrow Problem', '2026-03-11'),
    problem('d2', 'Beta Today', TODAY),
    problem('d4', 'Delta Today', TODAY),
    problem('d5', 'Epsilon Today', TODAY),
  ]

  it('returns all due problems sorted by earliest dueOn then title when unlimited', () => {
    const input = sample()
    const result = buildDailyQueue(input, 2, TODAY, null)
    expect(result.remainingCapacity).toBeNull()
    expect(result.limitReached).toBe(false)
    expect(result.waitingCount).toBe(0)
    expect(result.overdueCount).toBe(2)
    expect(result.nextDueIn).toBe(1)
    expect(result.queue.map((p) => p.title)).toEqual([
      'Two Sum',
      'Coin Change',
      'Alpha Today',
      'Beta Today',
      'Delta Today',
      'Epsilon Today',
      'Gamma Today',
    ])
    expect(result.allDue).toHaveLength(7)
  })

  it('caps the queue for limits 1, 3, and 5 with overdue priority and title tie-breaking', () => {
    const input = sample()

    const limit1 = buildDailyQueue(input, 0, TODAY, 1)
    expect(limit1.remainingCapacity).toBe(1)
    expect(limit1.queue.map((p) => p.title)).toEqual(['Two Sum'])
    expect(limit1.waitingCount).toBe(6)
    expect(limit1.overdueCount).toBe(1)
    expect(limit1.limitReached).toBe(false)

    const limit3 = buildDailyQueue(input, 0, TODAY, 3)
    expect(limit3.remainingCapacity).toBe(3)
    expect(limit3.queue.map((p) => p.title)).toEqual(['Two Sum', 'Coin Change', 'Alpha Today'])
    expect(limit3.waitingCount).toBe(4)
    expect(limit3.overdueCount).toBe(2)
    expect(limit3.limitReached).toBe(false)

    const limit5 = buildDailyQueue(input, 0, TODAY, 5)
    expect(limit5.remainingCapacity).toBe(5)
    expect(limit5.queue.map((p) => p.title)).toEqual(['Two Sum', 'Coin Change', 'Alpha Today', 'Beta Today', 'Delta Today'])
    expect(limit5.waitingCount).toBe(2)
    expect(limit5.overdueCount).toBe(2)
    expect(limit5.limitReached).toBe(false)
  })

  it('reduces remaining capacity by reviews done today and clamps at zero', () => {
    const input = sample()

    const partial = buildDailyQueue(input, 2, TODAY, 3)
    expect(partial.remainingCapacity).toBe(1)
    expect(partial.queue.map((p) => p.title)).toEqual(['Two Sum'])
    expect(partial.waitingCount).toBe(6)
    expect(partial.limitReached).toBe(false)

    const exact = buildDailyQueue(input, 3, TODAY, 3)
    expect(exact.remainingCapacity).toBe(0)
    expect(exact.queue).toEqual([])
    expect(exact.waitingCount).toBe(7)
    expect(exact.overdueCount).toBe(0)
    expect(exact.limitReached).toBe(true)
    expect(exact.nextDueIn).toBe(1)

    const over = buildDailyQueue(input, 8, TODAY, 3)
    expect(over.remainingCapacity).toBe(0)
    expect(over.queue).toEqual([])
    expect(over.waitingCount).toBe(7)
    expect(over.limitReached).toBe(true)
    expect(over.nextDueIn).toBe(1)
  })

  it('sets nextDueIn to tomorrow (1) when limit is reached even if no upcoming problems exist or next is far away', () => {
    const onlyDue = [problem('a', 'A', TODAY), problem('b', 'B', TODAY), problem('c', 'C', '2026-03-20')]
    const reachedWithFar = buildDailyQueue(onlyDue, 1, TODAY, 1)
    expect(reachedWithFar.limitReached).toBe(true)
    expect(reachedWithFar.waitingCount).toBe(2)
    expect(reachedWithFar.nextDueIn).toBe(1)

    const noUpcoming = [problem('a', 'A', TODAY)]
    const reachedNoUpcoming = buildDailyQueue(noUpcoming, 1, TODAY, 1)
    expect(reachedNoUpcoming.limitReached).toBe(true)
    expect(reachedNoUpcoming.waitingCount).toBe(1)
    expect(reachedNoUpcoming.nextDueIn).toBe(1)
  })

  it('reports limitReached false when cap is met with no waiting problems', () => {
    const input = [problem('u1', 'Later', '2026-03-14')]
    const result = buildDailyQueue(input, 3, TODAY, 3)
    expect(result.remainingCapacity).toBe(0)
    expect(result.allDue).toEqual([])
    expect(result.queue).toEqual([])
    expect(result.waitingCount).toBe(0)
    expect(result.limitReached).toBe(false)
    expect(result.nextDueIn).toBe(4)

    const empty = buildDailyQueue([], 3, TODAY, 3)
    expect(empty.limitReached).toBe(false)
    expect(empty.nextDueIn).toBeNull()
  })

  it('never includes upcoming problems in queue or waitingCount and never mutates input', () => {
    const input = sample()
    const snapshot = input.map((p) => ({ id: p.id, dueOn: p.dueOn }))
    const result = buildDailyQueue(input, 0, TODAY, 2)

    expect(result.allDue.every((p) => p.dueOn <= TODAY)).toBe(true)
    expect(result.queue.every((p) => p.dueOn <= TODAY)).toBe(true)
    expect(result.allDue.some((p) => p.id === 'u1' || p.id === 'u2')).toBe(false)
    expect(input.map((p) => ({ id: p.id, dueOn: p.dueOn }))).toEqual(snapshot)
  })
})
