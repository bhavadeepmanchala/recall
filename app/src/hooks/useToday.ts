import { useEffect, useState } from 'react'
import { toLocalIsoDate, type IsoDate } from '../lib/dates'

/**
 * The user's local date, kept current: it updates at local midnight and when
 * the tab comes back into view, so a page left open overnight moves on.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => toLocalIsoDate())

  useEffect(() => {
    const refresh = () => setToday(toLocalIsoDate())
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = window.setTimeout(refresh, midnight.getTime() - now.getTime() + 1000)
    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [today])

  return today
}
