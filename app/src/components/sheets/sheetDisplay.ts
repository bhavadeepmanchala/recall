import type { Sheet } from '../../lib/sheets'

/**
 * Splits a sheet's raw name like "Blind 75 (starter file, 15 of 75)" into
 * a clean display title ("Blind 75") and a badge ("Starter file, 15 of 75").
 */
export function sheetDisplay(sheet: Sheet): { title: string; badge?: string } {
  const match = /^(.+?)\s*\(([^)]+)\)$/.exec(sheet.name.trim())
  if (!match) return { title: sheet.name }
  const title = match[1]?.trim() || sheet.name
  const rawNote = match[2]?.trim()
  if (!rawNote) return { title }
  const badge = rawNote.charAt(0).toUpperCase() + rawNote.slice(1)
  return { title, badge }
}
