const RELOAD_STORAGE_KEY = 'recall:preload-reload-at'
const RELOAD_COOLDOWN_MS = 10_000

const CHUNK_ERROR_PATTERNS = [
  'failed to fetch dynamically imported module',
  'importing a module script failed',
  'error loading dynamically imported module',
  'loading chunk',
  'chunkloaderror',
]

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
        ? error
        : ''
  const lower = message.toLowerCase()
  return CHUNK_ERROR_PATTERNS.some((pattern) => lower.includes(pattern))
}

export interface PreloadRecoveryOptions {
  target?: Window
  reload?: () => void
  now?: () => number
  cooldownMs?: number
}

/**
 * Reloads the page once when Vite fails to fetch a stale chunk after a deploy,
 * using a sessionStorage timestamp to prevent reload loops.
 */
export function registerPreloadRecovery(options: PreloadRecoveryOptions = {}): () => void {
  const target = options.target ?? (typeof window !== 'undefined' ? window : undefined)
  if (!target) return () => {}

  const reload = options.reload ?? (() => target.location.reload())
  const now = options.now ?? (() => Date.now())
  const cooldownMs = options.cooldownMs ?? RELOAD_COOLDOWN_MS

  const onPreloadError = (event: Event) => {
    let shouldReload = false
    try {
      const current = now()
      const previous = target.sessionStorage.getItem(RELOAD_STORAGE_KEY)
      const previousMs = previous === null ? NaN : Number(previous)
      if (!Number.isFinite(previousMs) || current - previousMs >= cooldownMs) {
        target.sessionStorage.setItem(RELOAD_STORAGE_KEY, String(current))
        shouldReload = true
      }
    } catch {
      // sessionStorage unavailable; skip automatic reload to avoid a loop.
      shouldReload = false
    }

    if (shouldReload) {
      event.preventDefault()
      reload()
    }
  }

  target.addEventListener('vite:preloadError', onPreloadError)
  return () => target.removeEventListener('vite:preloadError', onPreloadError)
}
