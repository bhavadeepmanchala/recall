import { useState } from 'react'
import { useNavigate } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge, Button, Input } from '../components/ui'
import { resetDemoData } from '../data'
import { useAuth } from '../hooks/useAuth'
import { parseDailyReviewLimit, useDailyReviewLimit } from '../hooks/useDailyReviewLimit'
import { useTheme, type Theme } from '../hooks/useTheme'
import { useToast } from '../hooks/useToast'
import { cn } from '../lib/cn'
import { errorMessage } from '../lib/errors'

const THEME_OPTIONS: readonly { value: Theme; label: string }[] = [
  { value: 'dark', label: 'Dark' },
  { value: 'light', label: 'Light' },
]

export default function Settings() {
  const { user, mode, signOut } = useAuth()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [theme, setTheme] = useTheme()
  const [dailyLimit, setDailyLimit] = useDailyReviewLimit()
  const [draftState, setDraftState] = useState<{ value: string; syncedLimit: number | null }>(() => ({
    value: dailyLimit === null ? '' : String(dailyLimit),
    syncedLimit: dailyLimit,
  }))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const draft = draftState.syncedLimit === dailyLimit ? draftState.value : dailyLimit === null ? '' : String(dailyLimit)
  const isInvalidDraft = draft.trim() !== '' && parseDailyReviewLimit(draft) === null
  const limitHint = isInvalidDraft
    ? 'Enter a whole number of 1 or more. Treated as unlimited.'
    : dailyLimit !== null
      ? `Showing up to ${dailyLimit} ${dailyLimit === 1 ? 'problem' : 'problems'} per day. Overflow rolls over to tomorrow.`
      : 'Unlimited. All due problems appear on Today.'

  const handleLimitChange = (raw: string) => {
    const parsed = parseDailyReviewLimit(raw)
    setDraftState({ value: raw, syncedLimit: parsed })
    setDailyLimit(parsed)
  }

  const handleClearLimit = () => {
    setDraftState({ value: '', syncedLimit: null })
    setDailyLimit(null)
  }

  const handleSignOut = async () => {
    setPending(true)
    setError(null)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (cause) {
      setError(errorMessage(cause))
      setPending(false)
    }
  }

  const handleResetDemo = () => {
    if (resetDemoData()) {
      showToast('Demo data reset to 40 sample problems.')
    }
  }

  return (
    <>
      <PageHeader title="Settings" badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}>
        <span>Account state and how your review schedule is computed.</span>
      </PageHeader>

      <div className="divide-y divide-line border-b border-line">
        <section aria-labelledby="settings-appearance" className="grid gap-6 py-8 first:pt-2 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
          <div className="flex flex-col gap-1">
            <h2 id="settings-appearance" className="font-title text-xl">
              Appearance
            </h2>
            <p className="text-sm text-muted">
              Choose dark or light mode for the app. Saved in this browser. The landing page always stays dark.
            </p>
          </div>

          <div className="flex flex-col items-start gap-3 rounded-card border border-line bg-surface p-5 sm:p-6">
            <div role="group" aria-label="Theme" className="inline-flex rounded-pill border border-line bg-surface-2 p-1">
              {THEME_OPTIONS.map((option) => {
                const active = theme === option.value
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      'min-h-11 rounded-pill px-5 text-sm font-medium transition-colors duration-150 lg:min-h-9',
                      active ? 'bg-highlight text-highlight-ink' : 'text-muted hover:text-text',
                    )}
                  >
                    {option.label}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <section aria-labelledby="settings-daily-limit" className="grid gap-6 py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
          <div className="flex flex-col gap-1">
            <h2 id="settings-daily-limit" className="font-title text-xl">
              Daily review limit
            </h2>
            <p className="text-sm text-muted">
              Cap how many due problems appear on Today each day. Saved in this browser. Leave empty for unlimited.
            </p>
          </div>

          <div className="flex flex-col items-start gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
            <div className="flex w-full max-w-sm flex-col gap-3 sm:flex-row sm:items-start">
              <div className="min-w-0 flex-1">
                <Input
                  label="Problems per day"
                  type="text"
                  inputMode="numeric"
                  placeholder="Unlimited"
                  autoComplete="off"
                  value={draft}
                  hint={limitHint}
                  onChange={(event) => handleLimitChange(event.target.value)}
                />
              </div>
              <Button
                variant="secondary"
                onClick={handleClearLimit}
                disabled={dailyLimit === null && draft === ''}
                className="sm:mt-6.5"
              >
                Unlimited
              </Button>
            </div>
          </div>
        </section>

        <section aria-labelledby="settings-account" className="grid gap-6 py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
          <div className="flex flex-col gap-1">
            <h2 id="settings-account" className="font-title text-xl">
              Account
            </h2>
            <p className="text-sm text-muted">
              {mode === 'supabase' ? 'Problems and review logs sync to your Supabase project.' : 'Demo mode runs in memory without an account.'}
            </p>
          </div>

          <div className="flex flex-col items-start gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
            {mode === 'supabase' ? (
              <>
                <p className="text-sm text-muted">
                  Signed in as <span className="font-medium text-text">{user?.email ?? 'your account'}</span>.
                </p>
                {error && (
                  <p role="alert" className="text-sm text-error">
                    {error}
                  </p>
                )}
                <Button variant="secondary" onClick={handleSignOut} disabled={pending} aria-busy={pending || undefined}>
                  {pending ? 'Signing out…' : 'Sign out'}
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm text-muted">
                  You&apos;re using sample data. Changes stay in memory for this session and reset when you reload.
                </p>
                <Button variant="secondary" onClick={handleResetDemo}>
                  Reset demo data
                </Button>
              </>
            )}
          </div>
        </section>

        <section aria-labelledby="settings-scheduler" className="grid gap-6 py-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12">
          <div className="flex flex-col gap-1">
            <h2 id="settings-scheduler" className="font-title text-xl">
              Scheduling model
            </h2>
            <p className="text-sm text-muted">
              Read-only SM-2-style parameters used across Today and the landing simulation.
            </p>
          </div>

          <dl className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface text-sm">
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
              <dt className="text-muted">First review (Struggled / Okay / Smooth)</dt>
              <dd className="tabular font-medium">1 / 2 / 4 days</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
              <dt className="text-muted">Minimum ease factor</dt>
              <dd className="tabular font-medium">1.30</dd>
            </div>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
              <dt className="text-muted">Maximum interval cap</dt>
              <dd className="tabular font-medium">365 days</dd>
            </div>
          </dl>
        </section>
      </div>
    </>
  )
}
