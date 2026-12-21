/**
 * A comparable form of a problem link, so copies of the same page match:
 * case, "www.", the query, the hash and a trailing slash are ignored, and
 * LeetCode links are reduced to /problems/<slug> (dropping /description and
 * similar tabs).
 */
export function problemLinkKey(url: string): string {
  try {
    const parsed = new URL(url.trim())
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    let path = parsed.pathname.toLowerCase().replace(/\/+$/, '')
    if (host === 'leetcode.com' || host === 'leetcode.cn') {
      const match = /^\/problems\/[^/]+/.exec(path)
      if (match) path = match[0]
    }
    return `${host}${path}`
  } catch {
    return url.trim().toLowerCase().replace(/\/+$/, '')
  }
}
