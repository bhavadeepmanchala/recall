import { useSyncExternalStore } from 'react'

function canMatch(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

/**
 * Live result of a CSS media query. `fallback` is used where matchMedia
 * doesn't exist (tests, very old browsers).
 */
export function useMediaQuery(query: string, fallback = false): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (!canMatch()) return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    () => (canMatch() ? window.matchMedia(query).matches : fallback),
    () => fallback,
  )
}

/** True when the user asked for less motion. Defaults to true where we can't tell, which is the safe choice. */
export function usePrefersReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)', true)
}
