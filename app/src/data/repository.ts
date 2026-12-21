/**
 * The data seam. The UI talks only to this interface, so the backend
 * (mock or Supabase) can change without touching any page.
 */
import type { IsoDate } from '../lib/dates'
import type { Confidence, Rating } from '../lib/scheduler'

export type { Confidence, Rating }

export const PLATFORMS = ['leetcode', 'codeforces', 'codechef', 'geeksforgeeks', 'hackerrank', 'other'] as const
export type Platform = (typeof PLATFORMS)[number]

export const PLATFORM_LABELS: Record<Platform, string> = {
  leetcode: 'LeetCode',
  codeforces: 'Codeforces',
  codechef: 'CodeChef',
  geeksforgeeks: 'GeeksforGeeks',
  hackerrank: 'HackerRank',
  other: 'Other',
}

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

export interface Problem {
  id: string
  title: string
  url?: string
  platform: Platform
  topic: string
  difficulty: Difficulty
  notes?: string
  sheetSlug?: string
  sheetItemKey?: string
  solvedOn: IsoDate
  reps: number
  intervalDays: number
  ease: number
  dueOn: IsoDate
  lastRating?: Rating
}

/** What a user types when logging a problem. `solvedOn` defaults to today. */
export interface NewProblem {
  title: string
  url?: string
  platform: Platform
  topic?: string
  difficulty: Difficulty
  notes?: string
  sheetSlug?: string
  sheetItemKey?: string
  solvedOn?: IsoDate
}

/** Fields that can be edited after logging. Scheduling fields change only through reviews. */
export type ProblemPatch = Partial<Omit<NewProblem, 'solvedOn' | 'sheetSlug' | 'sheetItemKey'>>

export interface ReviewLog {
  id: string
  problemId: string
  rating: Rating
  intervalAfter: number
  /** Full timestamp, as stored in the database. */
  reviewedAt: string
}

export interface Session {
  userId: string
  email: string
}

export interface Repository {
  getSession(): Promise<Session | null>
  signUp(email: string, password: string): Promise<void>
  signIn(email: string, password: string): Promise<void>
  signOut(): Promise<void>

  listProblems(): Promise<Problem[]>
  addProblem(input: NewProblem, confidence: Confidence): Promise<Problem>
  updateProblem(id: string, patch: ProblemPatch): Promise<Problem>
  deleteProblem(id: string): Promise<void>
  reviewProblem(id: string, rating: Rating): Promise<Problem>
  listReviews(sinceIso: string): Promise<ReviewLog[]>
}

/** An error whose message is safe to show the user as is. */
export class RepositoryError extends Error {
  readonly code: 'validation' | 'not-found' | 'duplicate' | 'auth'

  constructor(code: RepositoryError['code'], message: string) {
    super(message)
    this.name = 'RepositoryError'
    this.code = code
  }
}
