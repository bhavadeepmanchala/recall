import { useCallback, useSyncExternalStore } from 'react'

/**
 * Browser-local daily review limit preference stored in localStorage.
 * `null` means unlimited (the default).
 */
export const DAILY_REVIEW_LIMIT_KEY = 'recall:daily-review-limit'

const POSITIVE_INTEGER = /^[1-9]\d*$/
const listeners = new Set<() => void>()
// `undefined` means no in-memory fallback override; `null` means unlimited override when storage is blocked.
let fallbackLimit: number | null | undefined = undefined

/**
 * Strictly parses a daily review limit string.
 * Trims outer whitespace, rejects leading zeros, zero, negatives, decimals,
 * exponents, Infinity, NaN, unsafe integers, and non-numeric text.
 */
export function parseDailyReviewLimit(raw: string | null | undefined): number | null {
  if (raw == null) return null
  const trimmed = raw.trim()
  if (!POSITIVE_INTEGER.test(trimmed)) return null
  const parsed = Number(trimmed)
  if (!Number.isSafeInteger(parsed) || parsed < 1) return null
  return parsed
}

function normalizeLimit(value: number | null): number | null {
  if (value === null || !Number.isSafeInteger(value) || value < 1) return null
  return value
}

export function readDailyReviewLimit(): number | null {
  if (fallbackLimit !== undefined) return fallbackLimit
  try {
    return parseDailyReviewLimit(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY))
  } catch {
    return null
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === DAILY_REVIEW_LIMIT_KEY) {
      fallbackLimit = undefined
      listener()
    }
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

/**
 * Reads and updates the saved daily review limit (`null` = unlimited).
 * Updates same-tab subscribers immediately and stays in sync across tabs.
 */
export function useDailyReviewLimit() {
  const limit = useSyncExternalStore(subscribe, readDailyReviewLimit, () => null)
  const setLimit = useCallback((next: number | null) => {
    const normalized = normalizeLimit(next)
    try {
      if (normalized === null) localStorage.removeItem(DAILY_REVIEW_LIMIT_KEY)
      else localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, String(normalized))
      fallbackLimit = undefined
    } catch {
      // Private browsing or quota limits can block storage; keep the choice for this session.
      fallbackLimit = normalized
    }
    for (const listener of listeners) listener()
  }, [])
  return [limit, setLimit] as const
}
