/**
 * Dashboard numbers. Pure functions over problems and review logs, using the
 * user's local calendar dates like the scheduler does.
 */
import type { Problem, ReviewLog } from '../data/repository'
import { addDays, daysBetween, toLocalIsoDate, type IsoDate } from './dates'

/** The local calendar day a review happened on. */
export function reviewDay(review: ReviewLog): IsoDate {
  return toLocalIsoDate(new Date(review.reviewedAt))
}

/**
 * Consecutive days with at least one review, ending today. A streak that
 * reached yesterday still counts until today ends.
 */
export function currentStreak(reviews: ReviewLog[], today: IsoDate): number {
  const days = new Set(reviews.map(reviewDay))
  let day = days.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (days.has(day)) {
    streak += 1
    day = addDays(day, -1)
  }
  return streak
}

/** Reviews in the last 7 days, today included. */
export function reviewsThisWeek(reviews: ReviewLog[], today: IsoDate): number {
  return reviews.filter((review) => {
    const age = daysBetween(reviewDay(review), today)
    return age >= 0 && age < 7
  }).length
}

/** Problems due in the next 7 days, today and anything overdue included. */
export function dueThisWeek(problems: Problem[], today: IsoDate): number {
  const end = addDays(today, 6)
  return problems.filter((problem) => problem.dueOn <= end).length
}

export interface TopicStat {
  topic: string
  problems: number
  /** Ratings in the last 30 days for problems in this topic. */
  reviews: number
  /** Share of those ratings that were Good or Easy, from 0 to 1. Null with no reviews. */
  strength: number | null
}

/** Every topic with its problem count and recent strength, most problems first. */
export function topicStats(problems: Problem[], reviews: ReviewLog[], today: IsoDate): TopicStat[] {
  const topicOf = new Map(problems.map((p) => [p.id, p.topic]))
  const stats = new Map<string, { problems: number; reviews: number; good: number }>()
  for (const problem of problems) {
    const stat = stats.get(problem.topic) ?? { problems: 0, reviews: 0, good: 0 }
    stat.problems += 1
    stats.set(problem.topic, stat)
  }
  for (const review of reviews) {
    const age = daysBetween(reviewDay(review), today)
    const topic = topicOf.get(review.problemId)
    const stat = topic === undefined ? undefined : stats.get(topic)
    if (!stat || age < 0 || age >= 30) continue
    stat.reviews += 1
    if (review.rating >= 3) stat.good += 1
  }
  return [...stats.entries()]
    .map(([topic, s]) => ({ topic, problems: s.problems, reviews: s.reviews, strength: s.reviews ? s.good / s.reviews : null }))
    .sort((a, b) => b.problems - a.problems || a.topic.localeCompare(b.topic))
}

/** Topics with the lowest share of Good or Easy ratings in the last 30 days; more reviews break ties. */
export function weakestTopics(stats: TopicStat[], limit = 3): (TopicStat & { strength: number })[] {
  return stats
    // A topic with every rating Good or Easy is not weak, however few topics there are.
    .filter((stat): stat is TopicStat & { strength: number } => stat.strength !== null && stat.strength < 1)
    .sort((a, b) => a.strength - b.strength || b.reviews - a.reviews || a.topic.localeCompare(b.topic))
    .slice(0, limit)
}
