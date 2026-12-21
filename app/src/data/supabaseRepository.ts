/**
 * Supabase implementation of the Repository interface against supabase/schema.sql.
 * Scheduling uses the same pure functions as MockRepository, computed with the
 * user's local calendar date before writing to Postgres.
 */
import type { SupabaseClient } from '@supabase/supabase-js'
import { isIsoDate, toLocalIsoDate, type IsoDate } from '../lib/dates'
import { NetworkError } from '../lib/errors'
import { applyReview, initialSchedule, type ScheduleState } from '../lib/scheduler'
import {
  RepositoryError,
  type Confidence,
  type Difficulty,
  type NewProblem,
  type Platform,
  type Problem,
  type ProblemPatch,
  type Rating,
  type Repository,
  type ReviewLog,
  type Session,
} from './repository'
import { DEFAULT_TOPIC, validateCredentials, validateNewProblem, validateRating } from './validation'

export interface SupabaseRepositoryOptions {
  /** The user's local calendar date. Injectable for tests. */
  today?: () => IsoDate
  /** The current moment, used for review timestamps. */
  now?: () => Date
}

export interface UserProblemRow {
  id: string
  user_id: string
  title: string
  url: string | null
  platform: Platform
  topic: string
  difficulty: Difficulty
  notes: string | null
  sheet_slug: string | null
  sheet_item_key: string | null
  solved_on: string
  reps: number
  interval_days: number
  ease: number | string
  due_on: string
  last_rating: Rating | null
}

export interface ReviewLogRow {
  id: string
  user_id: string
  user_problem_id: string
  rating: Rating
  interval_after: number
  reviewed_at: string
}

/** Maps a snake_case `user_problems` row to the camelCase `Problem` model. */
export function toProblem(row: UserProblemRow): Problem {
  return {
    id: row.id,
    title: row.title,
    url: row.url ?? undefined,
    platform: row.platform,
    topic: row.topic,
    difficulty: row.difficulty,
    notes: row.notes ?? undefined,
    sheetSlug: row.sheet_slug ?? undefined,
    sheetItemKey: row.sheet_item_key ?? undefined,
    solvedOn: row.solved_on,
    reps: row.reps,
    intervalDays: row.interval_days,
    ease: Number(row.ease),
    dueOn: row.due_on,
    lastRating: row.last_rating ?? undefined,
  }
}

/** Maps a validated `NewProblem` and computed schedule to a `user_problems` insert row. */
export function toProblemRow(
  userId: string,
  input: NewProblem,
  schedule: ScheduleState,
  solvedOn: IsoDate,
): Omit<UserProblemRow, 'id'> {
  return {
    user_id: userId,
    title: input.title,
    url: input.url ?? null,
    platform: input.platform,
    topic: input.topic ?? DEFAULT_TOPIC,
    difficulty: input.difficulty,
    notes: input.notes ?? null,
    sheet_slug: input.sheetSlug ?? null,
    sheet_item_key: input.sheetItemKey ?? null,
    solved_on: solvedOn,
    reps: schedule.reps,
    interval_days: schedule.intervalDays,
    ease: schedule.ease,
    due_on: schedule.dueOn,
    last_rating: null,
  }
}

function toReviewLog(row: ReviewLogRow): ReviewLog {
  return {
    id: row.id,
    problemId: row.user_problem_id,
    rating: row.rating,
    intervalAfter: row.interval_after,
    reviewedAt: row.reviewed_at,
  }
}

function parseSinceTimestamp(value: string): string {
  if (isIsoDate(value)) {
    const [y, m, d] = value.split('-').map(Number) as [number, number, number]
    return new Date(y, m - 1, d).toISOString()
  }
  const ms = Date.parse(value)
  if (Number.isNaN(ms)) throw new RepositoryError('validation', 'Use a date or timestamp like 2026-01-31.')
  return new Date(ms).toISOString()
}

function definedOnly<T extends object>(patch: T): Partial<T> {
  return Object.fromEntries(Object.entries(patch).filter(([, value]) => value !== undefined)) as Partial<T>
}

interface SupabaseLikeError {
  code?: string
  message?: string
  details?: string
  status?: number
  name?: string
}

/** Converts Supabase Auth / PostgREST / network errors into clear user-facing errors. */
export function mapSupabaseError(error: unknown): Error {
  if (error instanceof RepositoryError || error instanceof NetworkError) return error

  const err = (typeof error === 'object' && error !== null ? error : {}) as SupabaseLikeError
  const code = err.code ?? ''
  const message = err.message ?? (error instanceof Error ? error.message : '')
  const details = err.details ?? ''
  const status = err.status

  if (
    error instanceof TypeError ||
    err.name === 'AuthRetryableFetchError' ||
    status === 0 ||
    /failed to fetch|network\s?error|network request failed|fetch failed|load failed/i.test(message)
  ) {
    return new NetworkError('Couldn’t reach the server. Check your internet connection and try again.')
  }

  if (code === 'invalid_credentials' || /invalid login credentials/i.test(message)) {
    return new RepositoryError('auth', 'That email and password don’t match. Check them and try again.')
  }

  if (code === 'email_not_confirmed' || /email not confirmed/i.test(message)) {
    return new RepositoryError('auth', 'Confirm your email first. Open the link in your inbox, then log in.')
  }

  if (code === 'user_already_exists' || code === 'email_exists' || /already registered|already exists/i.test(message)) {
    return new RepositoryError('duplicate', 'An account with this email already exists. Log in instead.')
  }

  if (code === 'weak_password' || /password.*(at least|weak|short|character)/i.test(message)) {
    return new RepositoryError('validation', 'Use a password with at least 8 characters.')
  }

  if (code === 'validation_failed' || /invalid email|unable to validate email/i.test(message)) {
    return new RepositoryError('validation', 'Enter a valid email address, like you@example.com.')
  }

  if (
    code === 'over_request_rate_limit' ||
    code === 'over_email_send_rate_limit' ||
    status === 429 ||
    /rate limit|too many requests|for security purposes/i.test(message)
  ) {
    return new RepositoryError('auth', 'Too many attempts right now. Wait a minute and try again.')
  }

  if (code === 'signup_disabled' || /signups not allowed/i.test(message)) {
    return new RepositoryError('auth', 'New signups are turned off on this project. Check Supabase Auth settings.')
  }

  if (
    code === 'session_not_found' ||
    code === 'bad_jwt' ||
    code === 'PGRST301' ||
    status === 401 ||
    /jwt expired|invalid jwt|auth session missing/i.test(message)
  ) {
    return new RepositoryError('auth', 'Your session expired. Log in again to continue.')
  }

  if (code === '23505' || /duplicate key value violates unique constraint/i.test(message)) {
    if (/url|user_problems_url_uniq/i.test(`${message} ${details}`)) {
      return new RepositoryError('duplicate', 'You already logged this link. Edit that problem instead.')
    }
    return new RepositoryError('duplicate', 'That item already exists. Refresh the list and check.')
  }

  if (code === 'PGRST116') {
    return new RepositoryError('not-found', 'That problem no longer exists. Refresh the list.')
  }

  if (code === '42501' || status === 403 || /row-level security|permission denied/i.test(message)) {
    return new RepositoryError('auth', 'You don’t have permission to access that item. Log in again and try.')
  }

  if (code === '23514' || code === '23502' || code === '22P02' || code === '22003') {
    return new RepositoryError('validation', 'Some fields aren’t valid. Check your input and try again.')
  }

  return new NetworkError('Something went wrong on the server. Wait a moment and try again.')
}

export class SupabaseRepository implements Repository {
  private readonly client: SupabaseClient
  private readonly today: () => IsoDate
  private readonly now: () => Date

  constructor(client: SupabaseClient, options: SupabaseRepositoryOptions = {}) {
    this.client = client
    this.now = options.now ?? (() => new Date())
    this.today = options.today ?? (() => toLocalIsoDate(this.now()))
  }

  async getSession(): Promise<Session | null> {
    const { data, error } = await this.client.auth.getSession()
    if (error) throw mapSupabaseError(error)
    const user = data.session?.user
    if (!user) return null
    return { userId: user.id, email: user.email ?? '' }
  }

  async signUp(email: string, password: string): Promise<void> {
    validateCredentials(email, password)
    const { data, error } = await this.client.auth.signUp({
      email: email.trim(),
      password,
    })
    if (error) throw mapSupabaseError(error)
    // With email confirmation enabled, Supabase returns an existing user with empty identities instead of an error.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new RepositoryError('duplicate', 'An account with this email already exists. Log in instead.')
    }
  }

  async signIn(email: string, password: string): Promise<void> {
    if (!email.trim() || !password) {
      throw new RepositoryError('validation', 'Enter your email and password.')
    }
    const { error } = await this.client.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
    if (error) throw mapSupabaseError(error)
  }

  async signOut(): Promise<void> {
    const { error } = await this.client.auth.signOut()
    if (error) throw mapSupabaseError(error)
  }

  async listProblems(): Promise<Problem[]> {
    await this.requireUserId()
    const { data, error } = await this.client
      .from('user_problems')
      .select('*')
      .order('due_on', { ascending: true })
      .order('title', { ascending: true })
    if (error) throw mapSupabaseError(error)
    return ((data ?? []) as UserProblemRow[])
      .map(toProblem)
      .sort((a, b) => a.dueOn.localeCompare(b.dueOn) || a.title.localeCompare(b.title))
  }

  async addProblem(input: NewProblem, confidence: Confidence): Promise<Problem> {
    const userId = await this.requireUserId()
    if (confidence !== 'struggled' && confidence !== 'okay' && confidence !== 'smooth') {
      throw new RepositoryError('validation', 'Choose how the solve felt: struggled, okay or smooth.')
    }
    const clean = validateNewProblem(input)
    const solvedOn = clean.solvedOn ?? this.today()
    const schedule = initialSchedule(confidence, solvedOn)

    const { data, error } = await this.client
      .from('user_problems')
      .insert(toProblemRow(userId, clean, schedule, solvedOn))
      .select('*')
      .single()
    if (error) throw mapSupabaseError(error)
    return toProblem(data as UserProblemRow)
  }

  async updateProblem(id: string, patch: ProblemPatch): Promise<Problem> {
    await this.requireUserId()
    const current = await this.getProblemOrThrow(id)
    const clean = validateNewProblem({ ...current, ...definedOnly(patch) })

    const { data, error } = await this.client
      .from('user_problems')
      .update({
        title: clean.title,
        url: clean.url ?? null,
        platform: clean.platform,
        topic: clean.topic ?? current.topic,
        difficulty: clean.difficulty,
        notes: clean.notes ?? null,
      })
      .eq('id', id)
      .select('*')
      .single()
    if (error) throw mapSupabaseError(error)
    return toProblem(data as UserProblemRow)
  }

  async deleteProblem(id: string): Promise<void> {
    await this.requireUserId()
    const { data, error } = await this.client
      .from('user_problems')
      .delete()
      .eq('id', id)
      .select('id')
    if (error) throw mapSupabaseError(error)
    if (!data || data.length === 0) {
      throw new RepositoryError('not-found', 'That problem no longer exists. Refresh the list.')
    }
  }

  async reviewProblem(id: string, rating: Rating): Promise<Problem> {
    const userId = await this.requireUserId()
    validateRating(rating)
    const current = await this.getProblemOrThrow(id)
    const next = applyReview(current, rating, this.today())

    const { data: updated, error: updateError } = await this.client
      .from('user_problems')
      .update({
        reps: next.reps,
        interval_days: next.intervalDays,
        ease: next.ease,
        due_on: next.dueOn,
        last_rating: rating,
      })
      .eq('id', id)
      .select('*')
      .single()
    if (updateError) throw mapSupabaseError(updateError)

    const { error: logError } = await this.client
      .from('review_logs')
      .insert({
        user_id: userId,
        user_problem_id: id,
        rating,
        interval_after: next.intervalDays,
        reviewed_at: this.now().toISOString(),
      })
    if (logError) throw mapSupabaseError(logError)

    return toProblem(updated as UserProblemRow)
  }

  async listReviews(sinceIso: string): Promise<ReviewLog[]> {
    await this.requireUserId()
    const sinceTimestamp = parseSinceTimestamp(sinceIso)
    const { data, error } = await this.client
      .from('review_logs')
      .select('*')
      .gte('reviewed_at', sinceTimestamp)
      .order('reviewed_at', { ascending: true })
    if (error) throw mapSupabaseError(error)
    return ((data ?? []) as ReviewLogRow[])
      .map(toReviewLog)
      .sort((a, b) => a.reviewedAt.localeCompare(b.reviewedAt))
  }

  private async requireUserId(): Promise<string> {
    const session = await this.getSession()
    if (!session) throw new RepositoryError('auth', 'Log in to see your problems.')
    return session.userId
  }

  private async getProblemOrThrow(id: string): Promise<Problem> {
    const { data, error } = await this.client
      .from('user_problems')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (error) throw mapSupabaseError(error)
    if (!data) throw new RepositoryError('not-found', 'That problem no longer exists. Refresh the list.')
    return toProblem(data as UserProblemRow)
  }
}
