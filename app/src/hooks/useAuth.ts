import { useContext } from 'react'
import { dataSource, repository } from '../data'
import { clearProblemCache } from '../data/problemCache'
import { AuthContext, type AuthContextValue } from './authContext'

/** Reads the current auth session, loading state, and auth actions. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (ctx) return ctx

  // Safe fallback when a page is rendered standalone outside routes/AuthProvider.
  return {
    user: null,
    loading: false,
    mode: dataSource,
    signIn: (email, password) => repository.signIn(email, password),
    signUp: async (email, password) => {
      await repository.signUp(email, password)
      return repository.getSession()
    },
    signOut: async () => {
      await repository.signOut()
      clearProblemCache()
    },
  }
}
