import { beforeEach, describe, expect, it, vi } from 'vitest'
import { isChunkLoadError, registerPreloadRecovery } from './preloadRecovery'

describe('isChunkLoadError', () => {
  it('recognizes dynamic import and chunk load failures', () => {
    expect(isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: https://example.com/Landing-abc.js'))).toBe(true)
    expect(isChunkLoadError(new Error('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('Something unrelated'))).toBe(false)
  })
})

describe('registerPreloadRecovery', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('reloads once on vite:preloadError and prevents reload loops within cooldown', () => {
    let time = 1_000_000
    const reload = vi.fn()
    const cleanup = registerPreloadRecovery({ reload, now: () => time, cooldownMs: 10_000 })

    try {
      const first = new Event('vite:preloadError', { cancelable: true })
      window.dispatchEvent(first)
      expect(reload).toHaveBeenCalledTimes(1)
      expect(first.defaultPrevented).toBe(true)

      time += 2_000
      const second = new Event('vite:preloadError', { cancelable: true })
      window.dispatchEvent(second)
      expect(reload).toHaveBeenCalledTimes(1)
      expect(second.defaultPrevented).toBe(false)

      time += 10_000
      const third = new Event('vite:preloadError', { cancelable: true })
      window.dispatchEvent(third)
      expect(reload).toHaveBeenCalledTimes(2)
      expect(third.defaultPrevented).toBe(true)
    } finally {
      cleanup()
    }
  })

  it('does not throw or reload when sessionStorage is unavailable', () => {
    const reload = vi.fn()
    const getSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError')
    })
    const cleanup = registerPreloadRecovery({ reload })

    try {
      const event = new Event('vite:preloadError', { cancelable: true })
      window.dispatchEvent(event)
      expect(reload).not.toHaveBeenCalled()
      expect(event.defaultPrevented).toBe(false)
    } finally {
      cleanup()
      getSpy.mockRestore()
    }
  })
})
