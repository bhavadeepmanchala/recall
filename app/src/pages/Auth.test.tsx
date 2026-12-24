import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DataSource } from '../data'
import { MockRepository } from '../data/mockRepository'
import { clearProblemCache } from '../data/problemCache'
import { RepositoryError } from '../data/repository'
import { useProblems } from '../hooks/useProblems'

const testState: { mode: DataSource; repo: MockRepository; authListeners: Set<(event: string, session: unknown) => void> } = {
  mode: 'supabase',
  repo: new MockRepository({ seed: false, signedIn: false }),
  authListeners: new Set(),
}

vi.mock('../data', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data')>()
  return {
    ...actual,
    get dataSource() {
      return testState.mode
    },
    get repository() {
      return testState.repo
    },
  }
})

vi.mock('../data/supabaseClient', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../data/supabaseClient')>()
  return {
    ...actual,
    getSupabaseClient: () => ({
      auth: {
        onAuthStateChange: (cb: (event: string, session: unknown) => void) => {
          testState.authListeners.add(cb)
          return {
            data: {
              subscription: {
                unsubscribe: () => {
                  testState.authListeners.delete(cb)
                },
              },
            },
          }
        },
      },
    }),
  }
})

async function renderAppAt(path: string) {
  const { routes } = await import('../routes')
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('Auth flows and route protection (supabase mode)', () => {
  beforeEach(() => {
    testState.mode = 'supabase'
    testState.repo = new MockRepository({ seed: false, signedIn: false })
    testState.authListeners.clear()
  })

  it('redirects protected app routes to /login when signed out', async () => {
    await renderAppAt('/today')
    expect(await screen.findByRole('heading', { name: 'Log in', level: 1 })).toBeInTheDocument()
  }, 10_000)

  it.each(['/problems', '/sheets', '/dashboard', '/settings'])('redirects %s to /login when signed out', async (path) => {
    await renderAppAt(path)
    expect(await screen.findByRole('heading', { name: 'Log in', level: 1 })).toBeInTheDocument()
  })

  it('redirects /login and /signup to /today when signed in', async () => {
    testState.repo = new MockRepository({ seed: true, signedIn: true })
    await renderAppAt('/login')
    expect(await screen.findByRole('heading', { name: 'Today', level: 1 })).toBeInTheDocument()

    await renderAppAt('/signup')
    expect(await screen.findAllByRole('heading', { name: 'Today', level: 1 })).not.toHaveLength(0)
  })

  it('validates email format and minimum 8 character password on Signup before calling repository', async () => {
    const user = userEvent.setup()
    const signUpSpy = vi.spyOn(testState.repo, 'signUp')
    await renderAppAt('/signup')

    const submit = await screen.findByRole('button', { name: 'Create account' })
    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.type(screen.getByLabelText('Password'), 'short7')
    await user.click(submit)

    expect(screen.getByText('Enter a valid email address, like you@example.com.')).toBeInTheDocument()
    expect(screen.getByText('Use a password with at least 8 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveFocus()
    expect(signUpSpy).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'valid@example.com')
    await user.click(submit)
    expect(screen.getByLabelText('Password')).toHaveFocus()
    expect(signUpSpy).not.toHaveBeenCalled()
  })

  it('shows a non-error check-your-email message when signup returns a user without a session', async () => {
    const user = userEvent.setup()
    vi.spyOn(testState.repo, 'signUp').mockResolvedValueOnce(undefined)
    vi.spyOn(testState.repo, 'getSession').mockResolvedValue(null)

    await renderAppAt('/signup')
    await user.type(await screen.findByLabelText('Email'), 'student@example.com')
    await user.type(screen.getByLabelText('Password'), 'longpass1')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    const status = await screen.findByRole('status')
    expect(status).toHaveTextContent(/student@example\.com/)
    expect(status).toHaveTextContent(/confirmation link/i)
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Go to log in' })).toHaveAttribute('href', '/login')
  })

  it('displays inline error text when login fails and shows loading state while pending', async () => {
    const user = userEvent.setup()
    let rejectLogin: ((err: unknown) => void) | undefined
    vi.spyOn(testState.repo, 'signIn').mockImplementation(
      () =>
        new Promise((_resolve, reject) => {
          rejectLogin = reject
        }),
    )

    await renderAppAt('/login')
    await user.type(await screen.findByLabelText('Email'), 'student@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrongpass')
    await user.click(screen.getByRole('button', { name: 'Log in' }))

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
    rejectLogin?.(new RepositoryError('auth', 'That email and password don’t match. Check them and try again.'))

    expect(await screen.findByRole('alert')).toHaveTextContent('That email and password don’t match.')
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('shows signed-in email and Sign out on Settings in supabase mode, and clears cached problems on sign out', async () => {
    const user = userEvent.setup()
    testState.repo = new MockRepository({ seed: true, signedIn: true })

    function Probe() {
      const { problems } = useProblems()
      return <p data-testid="probe-count">{problems ? problems.length : 'none'}</p>
    }

    const { routes } = await import('../routes')
    render(
      <>
        <Probe />
        <RouterProvider router={createMemoryRouter(routes, { initialEntries: ['/settings'] })} />
      </>,
    )

    expect(await screen.findByText('demo@example.com')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByTestId('probe-count')).toHaveTextContent('40'))

    await user.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Log in', level: 1 })).toBeInTheDocument()
    expect(screen.getByTestId('probe-count')).toHaveTextContent('none')
  })

  it('links Start revising to /signup in supabase mode', async () => {
    await renderAppAt('/')
    const links = await screen.findAllByRole('link', { name: 'Start revising' })
    for (const link of links) {
      expect(link).toHaveAttribute('href', '/signup')
    }
  })

  it.each([
    { path: '/login', autoComplete: 'current-password' },
    { path: '/signup', autoComplete: 'new-password' },
  ])('toggles password visibility via click and keyboard without submitting on $path', async ({ path, autoComplete }) => {
    const user = userEvent.setup()
    const signInSpy = vi.spyOn(testState.repo, 'signIn')
    const signUpSpy = vi.spyOn(testState.repo, 'signUp')

    await renderAppAt(path)
    const passwordInput = await screen.findByLabelText('Password')
    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(passwordInput).toHaveAttribute('autocomplete', autoComplete)

    const toggle = screen.getByRole('button', { name: 'Show password' })
    expect(toggle).toHaveAttribute('type', 'button')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')

    await user.click(toggle)
    expect(passwordInput).toHaveAttribute('type', 'text')
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true')

    passwordInput.focus()
    await user.tab()
    const hideToggle = screen.getByRole('button', { name: 'Hide password' })
    expect(hideToggle).toHaveFocus()
    await user.keyboard(' ')

    expect(passwordInput).toHaveAttribute('type', 'password')
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute('aria-pressed', 'false')
    expect(signInSpy).not.toHaveBeenCalled()
    expect(signUpSpy).not.toHaveBeenCalled()
  })
})

describe('Settings in mock mode and cache clear', () => {
  it('shows "You\'re using sample data" and Reset demo data in mock mode', async () => {
    testState.mode = 'mock'
    testState.repo = new MockRepository({ seed: true, signedIn: true })
    await renderAppAt('/settings')
    expect(await screen.findByText(/You're using sample data/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reset demo data' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign out' })).not.toBeInTheDocument()
  })

  it('clears hook state when clearProblemCache is triggered', async () => {
    testState.mode = 'mock'
    testState.repo = new MockRepository({ seed: true, signedIn: true })
    function Probe() {
      const { problems } = useProblems()
      return <p data-testid="count">{problems ? problems.length : 'empty'}</p>
    }
    render(<Probe />)
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('40'))
    clearProblemCache()
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('empty'))
  })
})
