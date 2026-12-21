/**
 * Loads and validates the sheet files in the repo's top-level `sheets/`
 * folder. A broken file is skipped with a readable error instead of breaking
 * the page, so a contributor sees exactly what to fix.
 */
import { DIFFICULTIES, PLATFORMS, type Difficulty, type Platform, type Problem } from '../data/repository'
import { LIMITS } from '../data/validation'
import { problemLinkKey } from './urls'

export interface SheetItem {
  key: string
  title: string
  url: string
  platform: Platform
  topic: string
  difficulty: Difficulty
}

export interface Sheet {
  slug: string
  name: string
  author: string
  sourceUrl?: string
  items: SheetItem[]
}

export interface SheetLoadResult {
  sheets: Sheet[]
  errors: string[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function isWebLink(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

/** Returns the sheet, or throws an Error whose message names the problem. */
export function parseSheet(raw: unknown, file: string): Sheet {
  const fail = (message: string): never => {
    throw new Error(`${file}: ${message}`)
  }
  if (!isRecord(raw)) fail('the file must contain one JSON object.')
  const data = raw as Record<string, unknown>
  const slug = text(data.slug) ?? fail('add a "slug".')
  if (!/^[a-z0-9-]+$/.test(slug)) fail('use only lowercase letters, numbers and hyphens in "slug".')
  const name = text(data.name) ?? fail('add a "name".')
  const author = text(data.author) ?? fail('add an "author" credit.')
  const sourceUrl = text(data.source_url)
  if (sourceUrl && !isWebLink(sourceUrl)) fail('"source_url" must be a full https:// link or empty.')
  if (!Array.isArray(data.items) || data.items.length === 0) fail('add at least one entry to "items".')

  const keys = new Set<string>()
  const items = (data.items as unknown[]).map((entry, index): SheetItem => {
    const where = `item ${index + 1}`
    if (!isRecord(entry)) return fail(`${where} must be an object.`)
    const key = text(entry.key) ?? fail(`${where} needs a "key".`)
    if (keys.has(key)) fail(`the key "${key}" is used twice; keys must be unique.`)
    keys.add(key)
    const title = text(entry.title) ?? fail(`${where} ("${key}") needs a "title".`)
    if (title.length > LIMITS.title) fail(`"${key}" has a title over ${LIMITS.title} characters.`)
    const url = text(entry.url) ?? fail(`"${key}" needs a "url".`)
    if (!isWebLink(url)) fail(`"${key}" has a "url" that isn't a full https:// link.`)
    if (url.length > LIMITS.url) fail(`"${key}" has a "url" over ${LIMITS.url} characters.`)
    const platform = entry.platform as Platform
    if (!PLATFORMS.includes(platform)) fail(`"${key}" has an unknown "platform". Use one of: ${PLATFORMS.join(', ')}.`)
    const difficulty = entry.difficulty as Difficulty
    if (!DIFFICULTIES.includes(difficulty)) fail(`"${key}" needs a "difficulty" of easy, medium or hard.`)
    const topic = (text(entry.topic) ?? 'general').toLowerCase()
    if (topic.length > LIMITS.topic) fail(`"${key}" has a topic over ${LIMITS.topic} characters.`)
    return { key, title, url, platform, topic, difficulty }
  })

  return { slug, name, author, sourceUrl, items }
}

/** Validates every file, keeping the good ones. Duplicate slugs keep the first file. */
export function loadSheets(files: Record<string, unknown>): SheetLoadResult {
  const sheets: Sheet[] = []
  const errors: string[] = []
  for (const [path, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const file = path.split('/').pop() ?? path
    try {
      const sheet = parseSheet(raw, file)
      if (sheets.some((s) => s.slug === sheet.slug)) throw new Error(`${file}: the slug "${sheet.slug}" is already used by another sheet.`)
      sheets.push(sheet)
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `${file}: couldn’t be read.`)
    }
  }
  return { sheets, errors }
}

/** The user's problem for a sheet item: added from the sheet, or logged earlier with the same link. */
export function findProblemForItem(problems: Problem[], sheet: Sheet, item: SheetItem): Problem | undefined {
  return (
    problems.find((p) => p.sheetSlug === sheet.slug && p.sheetItemKey === item.key) ??
    problems.find((p) => p.url !== undefined && problemLinkKey(p.url) === problemLinkKey(item.url))
  )
}

export function sheetProgress(problems: Problem[], sheet: Sheet): { added: number; total: number } {
  const added = sheet.items.filter((item) => findProblemForItem(problems, sheet, item)).length
  return { added, total: sheet.items.length }
}

// Every JSON file in the repo's sheets/ folder, bundled at build time.
const files = import.meta.glob('../../../sheets/*.json', { eager: true, import: 'default' })

export const { sheets: SHEETS, errors: SHEET_ERRORS } = loadSheets(files)
