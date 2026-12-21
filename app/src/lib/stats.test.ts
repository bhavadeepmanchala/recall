import { describe, expect, it } from 'vitest'
import type { Problem, Rating, ReviewLog } from '../data/repository'
import { currentStreak, dueThisWeek, reviewsThisWeek, topicStats, weakestTopics } from './stats'

const TODAY = '2026-03-02'

/** A review at 8pm local time on a date (Vitest runs in Asia/Kolkata). */
function review(day: string, rating: Rating = 3, problemId = 'p1', hour = 20): ReviewLog {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number]
  return { id: `${day}-${problemId}-${rating}-${hour}`, problemId, rating, intervalAfter: 3, reviewedAt: new Date(y, m - 1, d, hour).toISOString() }
}

function problem(id: string, topic: string, dueOn: string): Problem {
  return { id, title: id, platform: 'leetcode', topic, difficulty: 'easy', solvedOn: '2026-01-01', reps: 1, intervalDays: 3, ease: 2.5, dueOn }
}

describe('currentStreak', () => {
  it('counts consecutive days ending today, across a month boundary', () => {
    expect(currentStreak([review('2026-02-27'), review('2026-02-28'), review('2026-03-01'), review('2026-03-02')], TODAY)).toBe(4)
  })

  it('keeps a streak that reached yesterday alive until today ends', () => {
    expect(currentStreak([review('2026-02-28'), review('2026-03-01')], TODAY)).toBe(2)
  })

  it('is zero after a missed day, and counts a day once however many reviews', () => {
    expect(currentStreak([review('2026-02-28')], TODAY)).toBe(0)
    expect(currentStreak([review(TODAY, 3, 'a'), review(TODAY, 4, 'b')], TODAY)).toBe(1)
    expect(currentStreak([], TODAY)).toBe(0)
  })

  it('uses the local day, not the UTC day', () => {
    // 00:30 local on 2 March is still 1 March in UTC for Asia/Kolkata.
    expect(currentStreak([review(TODAY, 3, 'p1', 0)], TODAY)).toBe(1)
  })
})

describe('weekly counts', () => {
  it('counts reviews from the last 7 days only', () => {
    const reviews = [review('2026-02-23'), review('2026-02-24'), review('2026-03-01'), review(TODAY)]
    expect(reviewsThisWeek(reviews, TODAY)).toBe(3)
  })

  it('counts problems due within 7 days, overdue included', () => {
    const problems = [problem('a', 'x', '2026-02-20'), problem('b', 'x', TODAY), problem('c', 'x', '2026-03-08'), problem('d', 'x', '2026-03-09')]
    expect(dueThisWeek(problems, TODAY)).toBe(3)
  })
})

describe('topic stats', () => {
  const problems = [problem('g1', 'graphs', TODAY), problem('g2', 'graphs', TODAY), problem('a1', 'arrays', TODAY), problem('t1', 'trees', TODAY)]
  const reviews = [
    review('2026-03-01', 1, 'g1'),
    review('2026-02-28', 3, 'g2'),
    review('2026-02-27', 2, 'a1'),
    review('2026-03-01', 4, 'a1'),
    review('2026-03-01', 4, 't1'),
    // Older than 30 days: ignored.
    review('2026-01-15', 1, 't1'),
  ]

  it('counts problems per topic and the share of Good or Easy ratings in 30 days', () => {
    expect(topicStats(problems, reviews, TODAY)).toEqual([
      { topic: 'graphs', problems: 2, reviews: 2, strength: 0.5 },
      { topic: 'arrays', problems: 1, reviews: 2, strength: 0.5 },
      { topic: 'trees', problems: 1, reviews: 1, strength: 1 },
    ])
  })

  it('lists weakest topics first and leaves out perfect and unreviewed ones', () => {
    const stats = [...topicStats(problems, reviews, TODAY), { topic: 'dp', problems: 1, reviews: 0, strength: null }]
    expect(weakestTopics(stats).map((s) => s.topic)).toEqual(['arrays', 'graphs'])
  })
})
