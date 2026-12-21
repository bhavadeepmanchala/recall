import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, toLocalIsoDate } from '../lib/dates'
import { currentStreak, reviewsThisWeek, topicStats, weakestTopics } from '../lib/stats'
import { PLATFORMS } from './repository'
import { createSeed } from './seed'

const TODAY = '2026-03-10'
const NOW = new Date(2026, 2, 10, 14, 0, 0)

describe('createSeed', () => {
  it('is deterministic for the same today and now', () => {
    const first = createSeed(TODAY, NOW)
    const second = createSeed(TODAY, NOW)
    expect(first).toEqual(second)
  })

  it('produces about 40 problems across all six platforms, varied topics and difficulties', () => {
    const { problems } = createSeed(TODAY, NOW)
    expect(problems).toHaveLength(40)
    const platforms = new Set(problems.map((p) => p.platform))
    for (const platform of PLATFORMS) expect(platforms.has(platform)).toBe(true)

    const difficulties = new Set(problems.map((p) => p.difficulty))
    expect(difficulties).toEqual(new Set(['easy', 'medium', 'hard']))

    const topics = new Set(problems.map((p) => p.topic))
    expect(topics.size).toBeGreaterThanOrEqual(10)
  })

  it('includes overdue, due-today, and upcoming problems', () => {
    const { problems } = createSeed(TODAY, NOW)
    const overdue = problems.filter((p) => p.dueOn < TODAY)
    const dueToday = problems.filter((p) => p.dueOn === TODAY)
    const upcoming = problems.filter((p) => p.dueOn > TODAY)
    expect(overdue.length).toBeGreaterThanOrEqual(2)
    expect(dueToday.length).toBeGreaterThanOrEqual(4)
    expect(upcoming.length).toBeGreaterThan(20)
  })

  it('spans 10 to 12 weeks of review logs consistent with scheduler rules', () => {
    const { problems, reviews } = createSeed(TODAY, NOW)
    expect(reviews.length).toBeGreaterThanOrEqual(60)
    const ages = reviews.map((r) => daysBetween(toLocalIsoDate(new Date(r.reviewedAt)), TODAY))
    expect(Math.min(...ages)).toBeGreaterThanOrEqual(1)
    expect(Math.max(...ages)).toBeGreaterThanOrEqual(65)
    expect(Math.max(...ages)).toBeLessThanOrEqual(90)

    for (const problem of problems) {
      const mine = reviews.filter((r) => r.problemId === problem.id)
      const last = mine.at(-1)
      if (!problem.lastRating) {
        expect(mine).toEqual([])
        expect(addDays(problem.solvedOn, problem.intervalDays)).toBe(problem.dueOn)
      } else {
        expect(last?.rating).toBe(problem.lastRating)
        expect(last?.intervalAfter).toBe(problem.intervalDays)
        expect(addDays(toLocalIsoDate(new Date(last?.reviewedAt ?? '')), problem.intervalDays)).toBe(problem.dueOn)
      }
    }
  })

  it('gives dashboard stats a realistic streak, weekly activity, and weak topics', () => {
    const { problems, reviews } = createSeed(TODAY, NOW)
    expect(currentStreak(reviews, TODAY)).toBeGreaterThanOrEqual(3)
    expect(reviewsThisWeek(reviews, TODAY)).toBeGreaterThanOrEqual(5)
    const weakest = weakestTopics(topicStats(problems, reviews, TODAY))
    expect(weakest.length).toBeGreaterThan(0)
  })
})
