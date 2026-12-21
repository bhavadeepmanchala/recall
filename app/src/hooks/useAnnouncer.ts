import { useCallback, useState } from 'react'

/**
 * Text for a polite live region. Announcing the same message twice still
 * changes the text (a trailing no-break space), so screen readers read it again.
 */
export function useAnnouncer() {
  const [message, setMessage] = useState('')
  const announce = useCallback((next: string) => setMessage((current) => (current === next ? `${next}\u00a0` : next)), [])
  return [message, announce] as const
}
