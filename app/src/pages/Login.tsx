import { useId, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Link, useNavigate } from 'react-router'
import { BrandCurve, Button, Card, Input, Logo } from '../components/ui'
import { useAuth } from '../hooks/useAuth'
import { errorMessage } from '../lib/errors'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function Login() {
  const { signIn, mode } = useAuth()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const formId = useId()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    const nextErrors = {
      email: EMAIL_RE.test(email.trim()) ? undefined : 'Enter a valid email address, like you@example.com.',
      password: password ? undefined : 'Enter your password.',
    }
    setErrors(nextErrors)
    setFormError(null)
    if (nextErrors.email || nextErrors.password) {
      document.getElementById(`${formId}-${nextErrors.email ? 'email' : 'password'}`)?.focus()
      return
    }
    setPending(true)
    try {
      await signIn(email, password)
      navigate('/today', { replace: true })
    } catch (cause) {
      setFormError(errorMessage(cause))
      setPending(false)
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-2">
      <title>Log in · Recall</title>
      <aside className="hidden flex-col justify-between border-r border-line bg-ink-elevated p-12 lg:flex">
        <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-input font-title text-lg text-text">
          <Logo />
          Recall
        </Link>
        <div className="flex max-w-lg flex-col gap-6">
          <h2 className="font-title text-3xl leading-tight">
            Solve it once. Keep it <span className="text-highlight">for good.</span>
          </h2>
          <p className="text-muted">
            Your problem links, notes, and review intervals pick up right where you left them.
          </p>
          <div className="rounded-card border border-line bg-surface p-5">
            <BrandCurve />
          </div>
        </div>
        <p className="text-xs text-muted">No problem statements stored. Just titles, links, and your schedule.</p>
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
            <h1 className="font-title text-2xl">Log in</h1>
            <p className="text-sm text-muted">Pick up your revision where you left off.</p>
          </div>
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
              autoComplete="current-password"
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
              {pending ? 'Logging in…' : 'Log in'}
            </Button>
          </form>
          <p className="text-sm text-muted">
            New to Recall?{' '}
            <Link to="/signup" className="rounded-input text-highlight underline underline-offset-4">
              Create an account
            </Link>
          </p>
          {mode === 'mock' && (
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
