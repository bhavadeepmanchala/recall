import { lazy, Suspense, type ReactNode } from 'react'
import { Outlet, type RouteObject } from 'react-router'
import { AppLayout } from './components/layout/AppLayout'
import { AuthProvider } from './components/layout/AuthProvider'
import { RouteError } from './components/layout/RouteError'
import { GuestRoute, ProtectedRoute } from './components/layout/RouteGuards'
import Dashboard from './pages/Dashboard'
import NotFound from './pages/NotFound'
import Problems from './pages/Problems'
import Settings from './pages/Settings'
import SheetDetail from './pages/SheetDetail'
import Sheets from './pages/Sheets'
import Today from './pages/Today'

// The landing page will carry the heavy effects, so it loads separately.
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const Signup = lazy(() => import('./pages/Signup'))

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<div className="min-h-dvh" />}>{children}</Suspense>
}

function AuthRoot() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  )
}

export const routes: RouteObject[] = [
  {
    element: <AuthRoot />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: <Lazy><Landing /></Lazy> },
      {
        element: <GuestRoute />,
        children: [
          { path: '/login', element: <Lazy><Login /></Lazy> },
          { path: '/signup', element: <Lazy><Signup /></Lazy> },
        ],
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/today', element: <Today /> },
              { path: '/problems', element: <Problems /> },
              { path: '/sheets', element: <Sheets /> },
              { path: '/sheets/:slug', element: <SheetDetail /> },
              { path: '/dashboard', element: <Dashboard /> },
              { path: '/settings', element: <Settings /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFound /> },
    ],
  },
]
