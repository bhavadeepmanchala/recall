/**
 * Validation shared by every repository, so mock mode rejects exactly what
 * the real backend would. Messages say what is wrong and how to fix it.
 */
import { isIsoDate } from '../lib/dates'
import { DIFFICULTIES, PLATFORMS, RepositoryError, type NewProblem } from './repository'

export const LIMITS = { title: 200, topic: 60, notes: 5000, url: 2000 } as const

export const DEFAULT_TOPIC = 'general'

function optionalText(value: string | undefined): string | undefined {
  const trimmed = value?.trim()
  return trimmed ? trimmed : undefined
}

function fail(message: string): never {
  throw new RepositoryError('validation', message)
}

/** Returns a cleaned copy of the input or throws a RepositoryError. */
export function validateNewProblem(input: NewProblem): NewProblem {
  const title = input.title?.trim() ?? ''
  if (!title) fail('Enter a title for the problem.')
  if (title.length > LIMITS.title) fail(`Shorten the title to ${LIMITS.title} characters or fewer.`)

  const url = optionalText(input.url)
  if (url !== undefined) {
    if (url.length > LIMITS.url) fail(`Shorten the link to ${LIMITS.url} characters or fewer.`)
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      fail('Enter a full link that starts with https://, or leave the link empty.')
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      fail('Enter a link that starts with https://, or leave the link empty.')
    }
  }

  if (!PLATFORMS.includes(input.platform)) fail('Choose a platform from the list.')
  if (!DIFFICULTIES.includes(input.difficulty)) fail('Choose easy, medium or hard.')

  const topic = (optionalText(input.topic) ?? DEFAULT_TOPIC).toLowerCase()
  if (topic.length > LIMITS.topic) fail(`Shorten the topic to ${LIMITS.topic} characters or fewer.`)

  const notes = optionalText(input.notes)
  if (notes !== undefined && notes.length > LIMITS.notes) {
    fail(`Shorten the notes to ${LIMITS.notes} characters or fewer.`)
  }

  if (input.solvedOn !== undefined && !isIsoDate(input.solvedOn)) {
    fail('Enter the solve date as a real date, like 2026-01-31.')
  }

  const sheetSlug = optionalText(input.sheetSlug)
  const sheetItemKey = optionalText(input.sheetItemKey)
  if ((sheetSlug === undefined) !== (sheetItemKey === undefined)) {
    fail('A sheet problem needs both the sheet and the item. Add it again from the sheet.')
  }

  return {
    title,
    url,
    platform: input.platform,
    topic,
    difficulty: input.difficulty,
    notes,
    sheetSlug,
    sheetItemKey,
    solvedOn: input.solvedOn,
  }
}

export function validateRating(rating: number): asserts rating is 1 | 2 | 3 | 4 {
  if (rating !== 1 && rating !== 2 && rating !== 3 && rating !== 4) {
    fail('Choose Again, Hard, Good or Easy.')
  }
}

export function validateCredentials(email: string, password: string): void {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) fail('Enter a valid email address, like you@example.com.')
  // Supabase Auth's default minimum is 6 characters.
  if (password.length < 6) fail('Use a password with at least 6 characters.')
}
