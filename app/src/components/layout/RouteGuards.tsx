import { Navigate, Outlet } from 'react-router'
import { useAuth } from '../../hooks/useAuth'

/** Guards app routes in supabase mode; mock mode stays open without login. */
export function ProtectedRoute() {
  const { user, loading, mode } = useAuth()
  if (mode !== 'supabase') return <Outlet />
  if (loading) {
    return (
      <main role="status" aria-busy="true" className="min-h-dvh">
        <span className="sr-only">Loading account…</span>
      </main>
    )
  }
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

/** Redirects signed-in users away from Login and Signup in supabase mode. */
export function GuestRoute() {
  const { user, loading, mode } = useAuth()
  if (mode !== 'supabase') return <Outlet />
  if (loading) {
    return (
      <main role="status" aria-busy="true" className="grid min-h-dvh place-items-center px-4 py-12">
        <span className="sr-only">Loading account…</span>
      </main>
    )
  }
  if (user) return <Navigate to="/today" replace />
  return <Outlet />
}
