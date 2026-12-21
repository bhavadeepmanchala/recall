import { motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
import { repository } from '../../data'
import { subscribeProblemCacheClear, subscribeProblemsChanged } from '../../data/problemCache'
import { useAuth } from '../../hooks/useAuth'
import { useToday } from '../../hooks/useToday'
import { cn } from '../../lib/cn'
import { addDays } from '../../lib/dates'
import { currentStreak } from '../../lib/stats'
import { Logo, ToastProvider } from '../ui'

const NAV = [
  { to: '/today', label: 'Today', icon: 'M8 2v2M16 2v2M3 9h18M5 4h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z' },
  { to: '/problems', label: 'Problems', icon: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01' },
  { to: '/sheets', label: 'Sheets', icon: 'M4 4h12l4 4v12H4zM8 12h8M8 16h5' },
  { to: '/dashboard', label: 'Dashboard', icon: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { to: '/settings', label: 'Settings', icon: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 4v6M8 14v6' },
] as const

function NavIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  )
}

function useShellSummary() {
  const today = useToday()
  const [summary, setSummary] = useState<{ dueCount: number | null; streak: number | null }>({ dueCount: null, streak: null })

  useEffect(() => {
    let active = true
    const load = () => {
      Promise.all([repository.listProblems(), repository.listReviews(addDays(today, -365))])
        .then(([problems, reviews]) => {
          if (!active) return
          const dueCount = problems.filter((p) => p.dueOn <= today).length
          const streak = currentStreak(reviews, today)
          setSummary({ dueCount, streak })
        })
        .catch(() => {
          // Leave shell summary quiet on load failures; the active page shows the error.
        })
    }
    load()
    const unsubClear = subscribeProblemCacheClear(() => {
      setSummary({ dueCount: null, streak: null })
    })
    const unsubChange = subscribeProblemsChanged(load)
    return () => {
      active = false
      unsubClear()
      unsubChange()
    }
  }, [today])

  return summary
}

/** App frame: quiet left rail on desktop with sliding active indicator, tab bar on mobile. */
export function AppLayout() {
  const { mode } = useAuth()
  const { dueCount, streak } = useShellSummary()
  const { pathname } = useLocation()

  return (
    <ToastProvider>
      <div className="min-h-dvh md:flex">
          <button
            type="button"
            onClick={() => document.getElementById('main')?.focus()}
            className="sr-only z-30 rounded-input bg-highlight px-4 py-2 text-highlight-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
          >
            Skip to content
          </button>

          <nav
            aria-label="Main"
            className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-ink/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:sticky md:top-0 md:flex md:h-dvh md:w-60 md:shrink-0 md:flex-col md:overflow-y-auto md:border-t-0 md:border-r md:bg-ink-elevated md:pb-0"
          >
            <div className="hidden items-center justify-between px-5 pt-7 pb-6 md:flex">
              <NavLink to="/" className="flex min-h-11 items-center gap-2.5 rounded-input font-title text-xl transition-colors duration-150 hover:text-highlight lg:min-h-0">
                <Logo />
                Recall
              </NavLink>
            </div>

            <ul className="grid grid-cols-5 md:flex md:flex-1 md:flex-col md:gap-1 md:px-3">
              {NAV.map((item) => {
                const isToday = item.to === '/today'
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          'relative flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150',
                          'md:min-h-11 md:flex-row md:justify-between md:gap-3 md:rounded-input md:px-3 md:text-sm',
                          isActive ? 'font-medium text-highlight' : 'text-muted hover:text-text',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <>
                              <motion.span
                                layoutId="app-rail-active"
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                aria-hidden="true"
                                className="absolute inset-0 hidden rounded-input border border-line bg-surface md:block"
                              />
                              <motion.span
                                layoutId="app-tab-active"
                                transition={{ duration: 0.2, ease: 'easeOut' }}
                                aria-hidden="true"
                                className="absolute top-0 inset-x-4 h-0.5 rounded-pill bg-highlight md:hidden"
                              />
                            </>
                          )}
                          <span className="relative z-10 flex flex-col items-center gap-1 md:flex-row md:gap-3">
                            <NavIcon d={item.icon} />
                            <span>{item.label}</span>
                            {isToday && dueCount !== null && dueCount > 0 && (
                              <span
                                aria-hidden="true"
                                className="tabular absolute -top-1.5 -right-3.5 min-w-5 rounded-pill bg-highlight px-1 text-center text-xs leading-5 font-semibold text-highlight-ink md:hidden"
                              >
                                {dueCount}
                              </span>
                            )}
                          </span>
                          {isToday && dueCount !== null && (
                            <span
                              aria-hidden="true"
                              className={cn(
                                'tabular relative z-10 hidden rounded-pill px-2 py-0.5 text-xs font-medium md:inline-flex',
                                dueCount > 0
                                  ? isActive
                                    ? 'bg-highlight text-highlight-ink'
                                    : 'bg-highlight-soft text-highlight'
                                  : 'bg-surface-2 text-muted',
                              )}
                            >
                              {dueCount}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  </li>
                )
              })}
            </ul>

            <div className="hidden flex-col gap-3 border-t border-line px-4 py-4 text-xs text-muted md:flex">
              <div className="flex items-center justify-between px-1">
                <span>Streak</span>
                <span className="tabular font-medium text-text">
                  {streak === null ? '—' : streak === 1 ? '1 day' : `${streak} days`}
                </span>
              </div>
              {mode === 'mock' ? (
                <Link
                  to="/settings"
                  className="inline-flex min-h-11 items-center justify-between rounded-input border border-line bg-surface px-3 py-2 text-xs text-muted transition-colors duration-150 hover:border-text hover:text-text lg:min-h-0"
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true" className="size-1.5 rounded-pill bg-highlight" />
                    Demo data
                  </span>
                  <span className="text-highlight">Reset</span>
                </Link>
              ) : (
                <Link
                  to="/settings"
                  className="inline-flex min-h-11 items-center justify-between rounded-input px-1 py-0.5 text-xs text-muted transition-colors duration-150 hover:text-text lg:min-h-0"
                >
                  <span>Cloud sync</span>
                  <span className="text-text">Active</span>
                </Link>
              )}
            </div>
          </nav>

          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-app min-w-0 flex-1 px-4 pt-8 pb-28 outline-none sm:px-8 md:pb-14">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.div>
          </main>
        </div>
      </ToastProvider>
  )
}
