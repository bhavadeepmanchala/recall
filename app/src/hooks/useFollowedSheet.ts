import { useCallback, useSyncExternalStore } from 'react'

/**
 * The sheet the user follows. It's a preference for this browser, so it lives
 * in localStorage rather than the database (schema.sql has no table for it).
 */
const KEY = 'recall:followed-sheet'
const listeners = new Set<() => void>()

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

export function useFollowedSheet() {
  const followed = useSyncExternalStore(subscribe, read, () => null)
  const setFollowed = useCallback((slug: string | null) => {
    try {
      if (slug) localStorage.setItem(KEY, slug)
      else localStorage.removeItem(KEY)
    } catch {
      // Private browsing can block storage; following just won't persist.
    }
    for (const listener of listeners) listener()
  }, [])
  return [followed, setFollowed] as const
}
