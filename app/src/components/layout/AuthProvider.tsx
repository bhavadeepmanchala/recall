import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { dataSource, repository, type DataSource } from '../../data'
import { clearProblemCache } from '../../data/problemCache'
import type { Session } from '../../data/repository'
import { getSupabaseClient } from '../../data/supabaseClient'
import { AuthContext } from '../../hooks/authContext'

export interface AuthProviderProps {
  children: ReactNode
  /** Override for tests; defaults to VITE_DATA_SOURCE. */
  mode?: DataSource
}

/**
 * Reads the current session on load, listens for Supabase auth changes, and
 * clears cached problem data whenever the user signs out.
 */
export function AuthProvider({ children, mode = dataSource }: AuthProviderProps) {
  const [user, setUser] = useState<Session | null>(null)
  // Mock mode stays open without waiting on a login check.
  const [loading, setLoading] = useState(() => mode === 'supabase')
  const prevUserId = useRef<string | null>(null)

  useEffect(() => {
    let active = true

    repository
      .getSession()
      .then((session) => {
        if (!active) return
        prevUserId.current = session?.userId ?? null
        setUser(session)
      })
      .catch(() => {
        if (!active) return
        prevUserId.current = null
        setUser(null)
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    if (mode !== 'supabase') {
      return () => {
        active = false
      }
    }

    const { data } = getSupabaseClient().auth.onAuthStateChange((event, session) => {
      if (!active) return
      const nextUser: Session | null = session?.user
        ? { userId: session.user.id, email: session.user.email ?? '' }
        : null
      if (event === 'SIGNED_OUT' || (prevUserId.current && prevUserId.current !== nextUser?.userId)) {
        clearProblemCache()
      }
      prevUserId.current = nextUser?.userId ?? null
      setUser(nextUser)
      setLoading(false)
    })

    return () => {
      active = false
      data.subscription.unsubscribe()
    }
  }, [mode])

  const signIn = useCallback(async (email: string, password: string) => {
    await repository.signIn(email, password)
    const session = await repository.getSession()
    prevUserId.current = session?.userId ?? null
    setUser(session)
  }, [])

  const signUp = useCallback(async (email: string, password: string) => {
    await repository.signUp(email, password)
    const session = await repository.getSession()
    prevUserId.current = session?.userId ?? null
    setUser(session)
    return session
  }, [])

  const signOut = useCallback(async () => {
    await repository.signOut()
    clearProblemCache()
    prevUserId.current = null
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, mode, signIn, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}
