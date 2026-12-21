/**
 * Deterministic demo seed generator for mock mode.
 *
 * Produces 40 real DSA problems (titles and links only) across all six
 * platforms, 12 topics, and all three difficulties, with 10 to 12 weeks of
 * review logs derived directly from `initialSchedule` and `applyReview`.
 * Every date is relative to the caller's `today`.
 */
import { addDays, daysBetween, type IsoDate } from '../lib/dates'
import { applyReview, initialSchedule, type Confidence, type Rating } from '../lib/scheduler'
import type { Difficulty, Platform, Problem, ReviewLog } from './repository'

interface SeedSpec {
  title: string
  url: string
  platform: Platform
  topic: string
  difficulty: Difficulty
  notes?: string
  confidence: Confidence
  /** Sequence of ratings applied over time; empty means newly logged. */
  ratings: readonly Rating[]
  /** Desired due date offset relative to today (negative = overdue, 0 = due today). */
  dueIn: number
  /** Extra days added between early reviews to spread history across 10–12 weeks. */
  gapPad?: readonly number[]
}

const SPECS: readonly SeedSpec[] = [
  // Overdue (2)
  {
    title: 'Two Sum',
    url: 'https://leetcode.com/problems/two-sum/',
    platform: 'leetcode',
    topic: 'arrays',
    difficulty: 'easy',
    notes: 'Hash map of value to index, one pass.',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: -2,
    gapPad: [1, 2],
  },
  {
    title: 'Coin Change',
    url: 'https://leetcode.com/problems/coin-change/',
    platform: 'leetcode',
    topic: 'dynamic programming',
    difficulty: 'medium',
    notes: '1D bottom-up DP over target amount.',
    confidence: 'struggled',
    ratings: [2, 1],
    dueIn: -1,
    gapPad: [2, 4],
  },

  // Due today (5)
  {
    title: 'Product of Array Except Self',
    url: 'https://leetcode.com/problems/product-of-array-except-self/',
    platform: 'leetcode',
    topic: 'arrays',
    difficulty: 'medium',
    notes: 'Prefix pass left-to-right, suffix multiplier right-to-left.',
    confidence: 'okay',
    ratings: [2, 3],
    dueIn: 0,
    gapPad: [3, 5],
  },
  {
    title: 'Longest Substring Without Repeating Characters',
    url: 'https://leetcode.com/problems/longest-substring-without-repeating-characters/',
    platform: 'leetcode',
    topic: 'sliding window',
    difficulty: 'medium',
    notes: 'Track last seen index per char; move left pointer past duplicates.',
    confidence: 'struggled',
    ratings: [1],
    dueIn: 0,
    gapPad: [2],
  },
  {
    title: 'Edit Distance',
    url: 'https://leetcode.com/problems/edit-distance/',
    platform: 'leetcode',
    topic: 'dynamic programming',
    difficulty: 'hard',
    notes: '2D table comparing prefixes; insert, delete, replace.',
    confidence: 'struggled',
    ratings: [2, 2],
    dueIn: 0,
    gapPad: [4, 7],
  },
  {
    title: 'Chef and Subarrays',
    url: 'https://www.codechef.com/problems/CHEFARRP',
    platform: 'codechef',
    topic: 'arrays',
    difficulty: 'easy',
    confidence: 'okay',
    ratings: [],
    dueIn: 0,
  },
  {
    title: 'Topological Sort',
    url: 'https://www.geeksforgeeks.org/problems/topological-sort/1',
    platform: 'geeksforgeeks',
    topic: 'graphs',
    difficulty: 'medium',
    notes: 'Kahn’s algorithm with indegree queue.',
    confidence: 'okay',
    ratings: [3, 2],
    dueIn: 0,
    gapPad: [2, 3],
  },

  // Upcoming this week (days +1 to +6)
  {
    title: 'Valid Parentheses',
    url: 'https://leetcode.com/problems/valid-parentheses/',
    platform: 'leetcode',
    topic: 'stack',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [],
    dueIn: 1,
  },
  {
    title: 'Merge Intervals',
    url: 'https://leetcode.com/problems/merge-intervals/',
    platform: 'leetcode',
    topic: 'intervals',
    difficulty: 'medium',
    notes: 'Sort by start time, extend end if overlapping.',
    confidence: 'okay',
    ratings: [2, 3],
    dueIn: 1,
    gapPad: [2, 4],
  },
  {
    title: 'Watermelon',
    url: 'https://codeforces.com/problemset/problem/4/A',
    platform: 'codeforces',
    topic: 'math',
    difficulty: 'easy',
    notes: 'Even and strictly greater than 2.',
    confidence: 'smooth',
    ratings: [3, 3],
    dueIn: 2,
    gapPad: [4, 8],
  },
  {
    title: 'Minimum Window Substring',
    url: 'https://leetcode.com/problems/minimum-window-substring/',
    platform: 'leetcode',
    topic: 'sliding window',
    difficulty: 'hard',
    notes: 'Shrink left while formed === required.',
    confidence: 'struggled',
    ratings: [1, 3, 3],
    dueIn: 2,
    gapPad: [3, 6, 9],
  },
  {
    title: 'Number of Islands',
    url: 'https://leetcode.com/problems/number-of-islands/',
    platform: 'leetcode',
    topic: 'graphs',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 3,
    gapPad: [3, 6],
  },
  {
    title: 'Sherlock and Anagrams',
    url: 'https://www.hackerrank.com/challenges/sherlock-and-anagrams/problem',
    platform: 'hackerrank',
    topic: 'strings',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [2, 3],
    dueIn: 3,
    gapPad: [4, 5],
  },
  {
    title: 'Koko Eating Bananas',
    url: 'https://leetcode.com/problems/koko-eating-bananas/',
    platform: 'leetcode',
    topic: 'binary search',
    difficulty: 'medium',
    notes: 'Binary search on eating speed k in [1, max(piles)].',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 4,
    gapPad: [3, 5],
  },
  {
    title: 'Kadane’s Algorithm',
    url: 'https://www.geeksforgeeks.org/problems/kadanes-algorithm-1587115620/1',
    platform: 'geeksforgeeks',
    topic: 'arrays',
    difficulty: 'medium',
    confidence: 'smooth',
    ratings: [3, 3],
    dueIn: 4,
    gapPad: [5, 7],
  },
  {
    title: 'Jump Game',
    url: 'https://leetcode.com/problems/jump-game/',
    platform: 'leetcode',
    topic: 'greedy',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 4],
    dueIn: 5,
    gapPad: [4, 6],
  },
  {
    title: 'Way Too Long Words',
    url: 'https://codeforces.com/problemset/problem/71/A',
    platform: 'codeforces',
    topic: 'strings',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [4],
    dueIn: 5,
    gapPad: [6],
  },
  {
    title: 'LRU Cache',
    url: 'https://leetcode.com/problems/lru-cache/',
    platform: 'leetcode',
    topic: 'linked list',
    difficulty: 'medium',
    notes: 'Doubly linked list + map from key to node.',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 6,
    gapPad: [4, 8],
  },

  // Days +7 to +45, spanning up to 12 weeks of history
  {
    title: 'Best Time to Buy and Sell Stock',
    url: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/',
    platform: 'leetcode',
    topic: 'arrays',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 7,
    gapPad: [8, 14],
  },
  {
    title: 'Kth Smallest Element in a BST',
    url: 'https://leetcode.com/problems/kth-smallest-element-in-a-bst/',
    platform: 'leetcode',
    topic: 'trees',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 8,
    gapPad: [10, 14],
  },
  {
    title: 'House Robber',
    url: 'https://leetcode.com/problems/house-robber/',
    platform: 'leetcode',
    topic: 'dynamic programming',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 8,
    gapPad: [6, 12],
  },
  {
    title: 'Theatre Square',
    url: 'https://codeforces.com/problemset/problem/1/A',
    platform: 'codeforces',
    topic: 'math',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [4, 4],
    dueIn: 9,
    gapPad: [10, 15],
  },
  {
    title: 'Reverse Linked List',
    url: 'https://leetcode.com/problems/reverse-linked-list/',
    platform: 'leetcode',
    topic: 'linked list',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 10,
    gapPad: [12, 16],
  },
  {
    title: 'Daily Temperatures',
    url: 'https://leetcode.com/problems/daily-temperatures/',
    platform: 'leetcode',
    topic: 'stack',
    difficulty: 'medium',
    notes: 'Monotonic decreasing stack of indices.',
    confidence: 'okay',
    ratings: [3, 3],
    dueIn: 11,
    gapPad: [12, 18],
  },
  {
    title: 'Chef and Card Game',
    url: 'https://www.codechef.com/problems/CRDGAME',
    platform: 'codechef',
    topic: 'math',
    difficulty: 'easy',
    confidence: 'okay',
    ratings: [3, 4],
    dueIn: 13,
    gapPad: [9, 15],
  },
  {
    title: 'Binary Tree Level Order Traversal',
    url: 'https://leetcode.com/problems/binary-tree-level-order-traversal/',
    platform: 'leetcode',
    topic: 'trees',
    difficulty: 'medium',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 13,
    gapPad: [10, 18],
  },
  {
    title: 'Subarray Sum Equals K',
    url: 'https://leetcode.com/problems/subarray-sum-equals-k/',
    platform: 'leetcode',
    topic: 'arrays',
    difficulty: 'medium',
    notes: 'Count prefix sums matching (runningSum - k).',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 14,
    gapPad: [8, 12, 18],
  },
  {
    title: 'Kefa and First Steps',
    url: 'https://codeforces.com/problemset/problem/580/A',
    platform: 'codeforces',
    topic: 'dynamic programming',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 15,
    gapPad: [11, 16],
  },
  {
    title: 'Search in Rotated Sorted Array',
    url: 'https://leetcode.com/problems/search-in-rotated-sorted-array/',
    platform: 'leetcode',
    topic: 'binary search',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 16,
    gapPad: [7, 14, 20],
  },
  {
    title: 'BFS of Graph',
    url: 'https://www.geeksforgeeks.org/problems/bfs-traversal-of-graph/1',
    platform: 'geeksforgeeks',
    topic: 'graphs',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [4, 4],
    dueIn: 17,
    gapPad: [14, 22],
  },
  {
    title: 'Course Schedule',
    url: 'https://leetcode.com/problems/course-schedule/',
    platform: 'leetcode',
    topic: 'graphs',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 18,
    gapPad: [8, 14, 20],
  },
  {
    title: 'Distinct Numbers',
    url: 'https://cses.fi/problemset/task/1621',
    platform: 'other',
    topic: 'arrays',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [4, 4],
    dueIn: 19,
    gapPad: [14, 20],
  },
  {
    title: 'Balanced Brackets',
    url: 'https://www.hackerrank.com/challenges/balanced-brackets/problem',
    platform: 'hackerrank',
    topic: 'stack',
    difficulty: 'medium',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 20,
    gapPad: [6, 10, 18],
  },
  {
    title: 'Non-overlapping Intervals',
    url: 'https://leetcode.com/problems/non-overlapping-intervals/',
    platform: 'leetcode',
    topic: 'intervals',
    difficulty: 'medium',
    notes: 'Sort by earliest end time greedily.',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 21,
    gapPad: [6, 12, 18],
  },
  {
    title: 'Registration System',
    url: 'https://codeforces.com/problemset/problem/4/C',
    platform: 'codeforces',
    topic: 'strings',
    difficulty: 'medium',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 22,
    gapPad: [12, 20],
  },
  {
    title: 'Ciel and A-B Problem',
    url: 'https://www.codechef.com/problems/CIELAB',
    platform: 'codechef',
    topic: 'math',
    difficulty: 'easy',
    confidence: 'smooth',
    ratings: [4, 4],
    dueIn: 24,
    gapPad: [14, 21],
  },
  {
    title: 'Edit Distance (CSES)',
    url: 'https://cses.fi/problemset/task/1639',
    platform: 'other',
    topic: 'dynamic programming',
    difficulty: 'hard',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 25,
    gapPad: [10, 16, 22],
  },
  {
    title: 'Word Ladder',
    url: 'https://leetcode.com/problems/word-ladder/',
    platform: 'leetcode',
    topic: 'graphs',
    difficulty: 'hard',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 27,
    gapPad: [8, 16, 24],
  },
  {
    title: 'Fractional Knapsack',
    url: 'https://www.geeksforgeeks.org/problems/fractional-knapsack-1587115620/1',
    platform: 'geeksforgeeks',
    topic: 'greedy',
    difficulty: 'medium',
    confidence: 'smooth',
    ratings: [3, 4],
    dueIn: 28,
    gapPad: [15, 22],
  },
  {
    title: 'Median of Two Sorted Arrays',
    url: 'https://leetcode.com/problems/median-of-two-sorted-arrays/',
    platform: 'leetcode',
    topic: 'binary search',
    difficulty: 'hard',
    notes: 'Partition smaller array so left half has (m+n+1)/2 elements.',
    confidence: 'okay',
    ratings: [3, 3, 4],
    dueIn: 30,
    gapPad: [9, 16, 24],
  },
]

function timestampFor(date: IsoDate, index: number, step: number): string {
  const [y, m, d] = date.split('-').map(Number) as [number, number, number]
  // Place review timestamps in the evening (18:00–21:45 local) so dates strictly precede today.
  const hour = 18 + ((index + step) % 4)
  const minute = (index * 7 + step * 11) % 60
  return new Date(y, m - 1, d, hour, minute, 0, 0).toISOString()
}

/**
 * Generates a deterministic set of 40 problems and 10–12 weeks of review
 * logs relative to `today`. Every schedule state matches `scheduler.ts`.
 */
export function createSeed(today: IsoDate, now: Date): { problems: Problem[]; reviews: ReviewLog[] } {
  const problems: Problem[] = []
  const reviews: ReviewLog[] = []
  let reviewSeq = 0

  SPECS.forEach((spec, index) => {
    const id = `seed-${index + 1}`
    const dueOn = addDays(today, spec.dueIn)

    if (spec.ratings.length === 0) {
      const init = initialSchedule(spec.confidence, '2000-01-01')
      const solvedOn = addDays(dueOn, -init.intervalDays)
      const schedule = initialSchedule(spec.confidence, solvedOn)
      problems.push({
        id,
        title: spec.title,
        url: spec.url,
        platform: spec.platform,
        topic: spec.topic,
        difficulty: spec.difficulty,
        notes: spec.notes,
        solvedOn,
        ...schedule,
      })
      return
    }

    // Replay on a reference date to compute exact intervals per step.
    let sim = initialSchedule(spec.confidence, '2000-01-01')
    const intervalsBefore: number[] = [sim.intervalDays]
    const intervalsAfter: number[] = []
    for (const rating of spec.ratings) {
      sim = applyReview(sim, rating, '2000-01-01')
      intervalsAfter.push(sim.intervalDays)
      intervalsBefore.push(sim.intervalDays)
    }

    const finalInterval = intervalsAfter[intervalsAfter.length - 1] ?? 1
    const lastReviewOn = addDays(dueOn, -finalInterval)
    if (daysBetween(today, lastReviewOn) >= 0) {
      throw new Error(`Seed row "${spec.title}" has a review on or after today (${lastReviewOn} >= ${today}).`)
    }

    const reviewDates: IsoDate[] = new Array(spec.ratings.length)
    reviewDates[spec.ratings.length - 1] = lastReviewOn
    for (let k = spec.ratings.length - 2; k >= 0; k -= 1) {
      const nextDate = reviewDates[k + 1]
      const stepSpan = Math.max(1, (intervalsAfter[k] ?? 1) + (spec.gapPad?.[k + 1] ?? 1))
      if (nextDate) reviewDates[k] = addDays(nextDate, -stepSpan)
    }

    const firstReviewOn = reviewDates[0] ?? lastReviewOn
    const solveGap = Math.max(1, (intervalsBefore[0] ?? 1) + (spec.gapPad?.[0] ?? 1))
    const solvedOn = addDays(firstReviewOn, -solveGap)

    let state = initialSchedule(spec.confidence, solvedOn)
    spec.ratings.forEach((rating, step) => {
      const reviewOn = reviewDates[step] ?? lastReviewOn
      state = applyReview(state, rating, reviewOn)
      const reviewedAt = timestampFor(reviewOn, index, step)
      if (Date.parse(reviewedAt) >= now.getTime()) {
        throw new Error(`Seed review for "${spec.title}" is not strictly before now.`)
      }
      reviewSeq += 1
      reviews.push({
        id: `seed-review-${reviewSeq}`,
        problemId: id,
        rating,
        intervalAfter: state.intervalDays,
        reviewedAt,
      })
    })

    problems.push({
      id,
      title: spec.title,
      url: spec.url,
      platform: spec.platform,
      topic: spec.topic,
      difficulty: spec.difficulty,
      notes: spec.notes,
      solvedOn,
      ...state,
      lastRating: spec.ratings[spec.ratings.length - 1],
    })
  })

  reviews.sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt))
  return { problems, reviews }
}
