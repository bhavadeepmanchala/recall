import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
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
})
