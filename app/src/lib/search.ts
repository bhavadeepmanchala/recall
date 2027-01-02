/** Characters of context kept on each side of the first match in a snippet. */
const CONTEXT = { before: 16, after: 64 }

/**
 * Turns what was typed into a pattern that ignores case, or null for a blank search.
 * Special characters are escaped, so `a[i]` and `c++` are searched as typed.
 * The group keeps the matches when a text is split, see `splitMatches`.
 */
export function searchPattern(query: string): RegExp | null {
  const text = query.trim()
  if (!text) return null
  return new RegExp(`(${text.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')})`, 'iu')
}

/** Splits a text around its matches: parts at odd positions match, the others don't. */
export function splitMatches(text: string, pattern: RegExp): string[] {
  return text.split(pattern)
}

/** The text around the first match, with `…` where it is cut. Null when nothing matches. */
export function matchSnippet(text: string, pattern: RegExp): string | null {
  const match = pattern.exec(text)
  if (!match) return null
  const end = match.index + match[0].length
  // Spread into characters, so an emoji is never cut in half.
  const before = [...text.slice(0, match.index)]
  const after = [...text.slice(end)]
  const start = before.length > CONTEXT.before ? `…${before.slice(-CONTEXT.before).join('').replace(/^\S*\s+/, '')}` : before.join('')
  const rest = after.length > CONTEXT.after ? `${after.slice(0, CONTEXT.after).join('').replace(/\s+\S*$/, '')}…` : after.join('')
  return start + match[0] + rest
}
