import { lazy } from 'react'
import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { LazySection } from './components/landing/LazySection'
import { routes } from './routes'

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('routes', () => {
  it('shows Today with the number of problems due from sample data', async () => {
    renderAt('/today')
    expect(screen.getByRole('heading', { name: 'Today', level: 1 })).toBeInTheDocument()
    // Sample data has 2 overdue problems and 7 due today.
    expect(await screen.findByText(/7 due today/)).toBeInTheDocument()
    expect(document.title).toBe('Today · Recall')
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it.each(['/problems', '/sheets', '/dashboard', '/settings'])('renders %s inside the app frame', (path) => {
    renderAt(path)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Today' })).toBeInTheDocument()
  })

  it('loads the landing page lazily', async () => {
    renderAt('/')
    expect(await screen.findByRole('heading', { name: 'Solve it once. Keep it for good.' })).toBeInTheDocument()
  })

  it('shows a helpful page for unknown addresses', () => {
    renderAt('/nope')
    expect(screen.getByRole('heading', { name: 'This page doesn’t exist' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open Today' })).toHaveAttribute('href', '/today')
  })

  it('shows a friendly RouteError with a Reload button when a lazy route fails to load', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const BrokenLazyRoute = lazy(() =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/Landing-old.js')),
    )
    const root = routes[0]
    const testRoutes: RouteObject[] = [
      {
        element: root?.element,
        errorElement: root?.errorElement,
        children: [{ path: '/broken', element: <BrokenLazyRoute /> }],
      },
    ]

    try {
      render(<RouterProvider router={createMemoryRouter(testRoutes, { initialEntries: ['/broken'] })} />)
      expect(await screen.findByRole('heading', { name: 'This page couldn’t load' })).toBeInTheDocument()
      expect(screen.getByText(/newer version of Recall/i)).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
      expect(screen.queryByText(/Unexpected Application Error/i)).not.toBeInTheDocument()
    } finally {
      errSpy.mockRestore()
    }
  })

  it('shows a friendly fallback with a Reload button when a lazy landing section fails to load', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const BrokenSection = lazy(() =>
      Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/ContributeSection-old.js')),
    )

    try {
      render(
        <LazySection id="contribute" minHeight="20rem">
          <BrokenSection />
        </LazySection>,
      )
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent(/couldn’t load/i)
      expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument()
    } finally {
      errSpy.mockRestore()
    }
  })
})
