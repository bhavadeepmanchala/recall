/**
 * In-memory repository used when VITE_DATA_SOURCE=mock. It uses the same
 * scheduling and validation as the real backend, so UI work done against it
 * is trustworthy. Data resets on reload.
 */
import { isIsoDate, toLocalIsoDate, type IsoDate } from '../lib/dates'
import { applyReview, initialSchedule } from '../lib/scheduler'
import { problemLinkKey } from '../lib/urls'
import {
  RepositoryError,
  type Confidence,
  type NewProblem,
  type Problem,
  type ProblemPatch,
  type Rating,
  type Repository,
  type ReviewLog,
  type Session,
} from './repository'
import { validateCredentials, validateNewProblem, validateRating } from './validation'
import { createSeed } from './seed'

export interface MockRepositoryOptions {
  /** The user's local calendar date. Injectable for tests. */
  today?: () => IsoDate
  /** The current moment, used for review timestamps. */
  now?: () => Date
  /** Start with sample problems and reviews. Defaults to true. */
  seed?: boolean
  /** Start signed in as the demo user. Defaults to true. */
  signedIn?: boolean
}

export const DEMO_SESSION: Session = { userId: 'demo-user', email: 'demo@example.com' }

let fallbackId = 0
function newId(): string {
  // randomUUID only exists in secure contexts (https or localhost).
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  fallbackId += 1
  return `mock-${Date.now().toString(36)}-${fallbackId}`
}

function copy<T extends object>(value: T): T {
  return { ...value }
}

/** A bare date means local midnight on that day (the PRD's local-date rule); anything else is a timestamp. */
function parseSince(value: string): number {
  if (isIsoDate(value)) {
    const [y, m, d] = value.split('-').map(Number) as [number, number, number]
    return new Date(y, m - 1, d).getTime()
  }
  return Date.parse(value)
}

/** Drops keys whose value is undefined, so they mean "no change" (as with supabase-js). */
function definedOnly<T extends object>(patch: T): Partial<T> {
  return Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as Partial<T>
}

export class MockRepository implements Repository {
  // Every row carries its owner, like user_id in the database, so users only see their own rows.
  private problems = new Map<string, { ownerId: string; problem: Problem }>()
  private reviews: { ownerId: string; review: ReviewLog }[] = []
  private users = new Map<string, { userId: string; password: string }>()
  private session: Session | null
  private readonly today: () => IsoDate
  private readonly now: () => Date

  constructor(options: MockRepositoryOptions = {}) {
    this.now = options.now ?? (() => new Date())
    this.today = options.today ?? (() => toLocalIsoDate(this.now()))
    this.session = options.signedIn === false ? null : { ...DEMO_SESSION }
    if (options.seed !== false) {
      this.seedDemoUser()
    }
  }

  /** Replaces the demo user's in-memory data with a fresh deterministic seed. */
  resetDemoData(): void {
    const ownerId = DEMO_SESSION.userId
    for (const [id, row] of this.problems.entries()) {
      if (row.ownerId === ownerId) this.problems.delete(id)
    }
    this.reviews = this.reviews.filter((row) => row.ownerId !== ownerId)
    this.seedDemoUser()
  }

  private seedDemoUser(): void {
    const seed = createSeed(this.today(), this.now())
    const ownerId = DEMO_SESSION.userId
    for (const problem of seed.problems) this.problems.set(problem.id, { ownerId, problem })
    this.reviews.push(...seed.reviews.map((review) => ({ ownerId, review })))
  }

  async getSession(): Promise<Session | null> {
    return this.session ? copy(this.session) : null
  }

  async signUp(email: string, password: string): Promise<void> {
    validateCredentials(email, password)
    const key = email.trim().toLowerCase()
    if (this.users.has(key) || key === DEMO_SESSION.email) {
      throw new RepositoryError('duplicate', 'An account with this email already exists. Log in instead.')
    }
    const userId = newId()
    this.users.set(key, { userId, password })
    this.session = { userId, email: key }
  }

  async signIn(email: string, password: string): Promise<void> {
    const key = email.trim().toLowerCase()
    if (key === DEMO_SESSION.email) {
      this.session = { ...DEMO_SESSION }
      return
    }
    const user = this.users.get(key)
    if (!user || user.password !== password) {
      throw new RepositoryError('auth', 'That email and password don’t match. Check them and try again.')
    }
    this.session = { userId: user.userId, email: key }
  }

  async signOut(): Promise<void> {
    this.session = null
  }

  async listProblems(): Promise<Problem[]> {
    const ownerId = this.requireSession()
    return [...this.problems.values()]
      .filter((row) => row.ownerId === ownerId)
      .map((row) => row.problem)
      .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.title.localeCompare(b.title))
      .map(copy)
  }

  async addProblem(input: NewProblem, confidence: Confidence): Promise<Problem> {
    const ownerId = this.requireSession()
    if (confidence !== 'struggled' && confidence !== 'okay' && confidence !== 'smooth') {
      throw new RepositoryError('validation', 'Choose how the solve felt: struggled, okay or smooth.')
    }
    const clean = validateNewProblem(input)
    this.assertUniqueUrl(ownerId, clean.url)
    const solvedOn = clean.solvedOn ?? this.today()
    const problem: Problem = {
      id: newId(),
      title: clean.title,
      url: clean.url,
      platform: clean.platform,
      topic: clean.topic ?? 'general',
      difficulty: clean.difficulty,
      notes: clean.notes,
      sheetSlug: clean.sheetSlug,
      sheetItemKey: clean.sheetItemKey,
      solvedOn,
      ...initialSchedule(confidence, solvedOn),
    }
    this.problems.set(problem.id, { ownerId, problem })
    return copy(problem)
  }

  async updateProblem(id: string, patch: ProblemPatch): Promise<Problem> {
    const ownerId = this.requireSession()
    const current = this.getOrThrow(ownerId, id)
    const clean = validateNewProblem({ ...current, ...definedOnly(patch) })
    this.assertUniqueUrl(ownerId, clean.url, id)
    const updated: Problem = {
      ...current,
      title: clean.title,
      url: clean.url,
      platform: clean.platform,
      topic: clean.topic ?? current.topic,
      difficulty: clean.difficulty,
      notes: clean.notes,
    }
    this.problems.set(id, { ownerId, problem: updated })
    return copy(updated)
  }

  async deleteProblem(id: string): Promise<void> {
    const ownerId = this.requireSession()
    this.getOrThrow(ownerId, id)
    this.problems.delete(id)
    // Matches "on delete cascade" in the database.
    this.reviews = this.reviews.filter((row) => row.review.problemId !== id)
  }

  async reviewProblem(id: string, rating: Rating): Promise<Problem> {
    const ownerId = this.requireSession()
    validateRating(rating)
    const current = this.getOrThrow(ownerId, id)
    const next = applyReview(current, rating, this.today())
    const updated: Problem = { ...current, ...next, lastRating: rating }
    this.problems.set(id, { ownerId, problem: updated })
    this.reviews.push({
      ownerId,
      review: {
        id: newId(),
        problemId: id,
        rating,
        intervalAfter: next.intervalDays,
        reviewedAt: this.now().toISOString(),
      },
    })
    return copy(updated)
  }

  async listReviews(sinceIso: string): Promise<ReviewLog[]> {
    const ownerId = this.requireSession()
    const since = parseSince(sinceIso)
    if (Number.isNaN(since)) throw new RepositoryError('validation', 'Use a date or timestamp like 2026-01-31.')
    return this.reviews
      .filter((row) => row.ownerId === ownerId)
      .map((row) => row.review)
      .filter((review) => Date.parse(review.reviewedAt) >= since)
      .sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt))
      .map(copy)
  }

  /** Returns the signed-in user's id, or throws. */
  private requireSession(): string {
    if (!this.session) throw new RepositoryError('auth', 'Log in to see your problems.')
    return this.session.userId
  }

  private getOrThrow(ownerId: string, id: string): Problem {
    const row = this.problems.get(id)
    if (!row || row.ownerId !== ownerId) {
      throw new RepositoryError('not-found', 'That problem no longer exists. Refresh the list.')
    }
    return row.problem
  }

  private assertUniqueUrl(ownerId: string, url: string | undefined, exceptId?: string): void {
    if (url === undefined) return
    // Copies of the same page (www., a query, a tab like /description) count as the same link.
    const key = problemLinkKey(url)
    for (const { ownerId: owner, problem } of this.problems.values()) {
      if (owner === ownerId && problem.url !== undefined && problemLinkKey(problem.url) === key && problem.id !== exceptId) {
        throw new RepositoryError('duplicate', `You already logged this link as “${problem.title}”. Edit that problem instead.`)
      }
    }
  }
}
