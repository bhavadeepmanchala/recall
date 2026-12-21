import { useId, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate } from 'react-router'
import { BrandCurve, Button, buttonClasses, Card, Input, Logo } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

export default function Signup() {
  const { signUp, mode } = useAuth()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const formId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = {
      email: EMAIL_RE.test(email.trim()) ? undefined : 'Enter a valid email address, like you@example.com.',
      password:
        password.length >= MIN_PASSWORD_LENGTH
          ? undefined
          : `Use a password with at least ${MIN_PASSWORD_LENGTH} characters.`,
    }
    setErrors(nextErrors)
    setFormError(null)
    if (nextErrors.email || nextErrors.password) {
      document.getElementById(`${formId}-${nextErrors.email ? 'email' : 'password'}`)?.focus()
      return
    }
    setPending(true)
    try {
      const session = await signUp(email, password)
      if (session) {
        navigate('/today', { replace: true })
      } else {
        setConfirmEmail(email.trim())
        setPending(false)
      }
    } catch (cause) {
      setFormError(errorMessage(cause))
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>Create account · Recall</title>
      <aside className="hidden flex-col justify-between border-r border-line bg-ink-elevated p-12 lg:flex">
        <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-input font-title text-lg text-text">
          <Logo />
          Recall
        </Link>
        <div className="flex max-w-lg flex-col gap-6">
          <h2 className="font-title text-3xl leading-tight">
            One queue across every platform.
          </h2>
          <p className="text-muted">
            Log solves from LeetCode, Codeforces, CodeChef, or anywhere else. Recall schedules each review right before recall fades.
          </p>
          <div className="rounded-card border border-line bg-surface p-5">
            <BrandCurve />
          </div>
        </div>
        <p className="text-xs text-muted">Free, MIT-licensed, and yours to export or self-host.</p>
      </aside>

      <div className="grid place-items-center px-4 py-12 sm:px-8">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="w-full max-w-sm"
        >
        <Card className="flex w-full flex-col gap-5">
          <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-input font-title text-lg text-text lg:hidden">
            <Logo />
            Recall
          </Link>
          <div className="flex flex-col gap-1">
            <h1 className="font-title text-2xl">{confirmEmail ? 'Check your email' : 'Create your account'}</h1>
            {!confirmEmail && (
              <p className="text-sm text-muted">Save your problems and review schedule across devices.</p>
            )}
          </div>
          {confirmEmail ? (
            <div role="status" className="flex flex-col gap-4">
              <p className="text-sm text-muted">
                We sent a confirmation link to <span className="font-medium text-text">{confirmEmail}</span>. Open that
                link to confirm your account, then log in.
              </p>
              <Link to="/login" className={buttonClasses('primary', 'md', 'w-full')}>
                Go to log in
              </Link>
            </div>
          ) : (
            <form noValidate onSubmit={submit} className="flex flex-col gap-4">
              <Input
                id={`${formId}-email`}
                label="Email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                error={errors.email}
                required
              />
              <Input
                id={`${formId}-password`}
                label="Password"
                type="password"
                autoComplete="new-password"
                hint="At least 8 characters."
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                error={errors.password}
                required
              />
              {formError && (
                <p role="alert" className="text-sm text-error">
                  {formError}
                </p>
              )}
              <Button type="submit" disabled={pending} aria-busy={pending || undefined} className="w-full">
                {pending ? 'Creating account…' : 'Create account'}
              </Button>
            </form>
          )}
          {!confirmEmail && (
            <p className="text-sm text-muted">
              Already have an account?{' '}
              <Link to="/login" className="rounded-input text-highlight underline underline-offset-4">
                Log in
              </Link>
            </p>
          )}
          {mode === 'mock' && !confirmEmail && (
            <p className="text-xs text-muted">
              Mock mode is active — no account needed.{' '}
              <Link to="/today" className="rounded-input text-text underline underline-offset-4">
                Open Today
              </Link>
            </p>
          )}
        </Card>
        </motion.div>
      </div>
    </main>
  )
}
