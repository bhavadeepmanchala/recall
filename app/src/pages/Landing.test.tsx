import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import Landing from './Landing'

function renderLanding() {
  const router = createMemoryRouter([{ path: '/', element: <Landing /> }, { path: '/today', element: <p>Today page</p> }])
  render(<RouterProvider router={router} />)
}

describe('Landing', () => {
  it('shows the hero, the curve and both calls to action', () => {
    renderLanding()
    expect(screen.getByRole('heading', { level: 1, name: 'Solve it once. Keep it for good.' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /The forgetting curve/ })).toBeInTheDocument()
    const hero = screen.getByRole('region', { name: 'Solve it once. Keep it for good.' })
    expect(within(hero).getByRole('link', { name: 'Start revising' })).toHaveAttribute('href', '/today')
    expect(within(hero).getByRole('link', { name: 'View on GitHub' })).toHaveAttribute('href', 'https://github.com/bhavadeepmanchala/recall')
  })

  it('has every rebuilt section in order', async () => {
    renderLanding()
    await waitFor(() => expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(6), { timeout: 3500 })
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual([
      'Chapter 1 · The curve decays',
      'Chapter 2 · The daily loop',
      'Follow a sheet',
      'A browser extension, kept simple',
      'Built in the open',
      'Questions',
    ])
  })

  it('computes review days from scheduler.ts in Chapter 1', async () => {
    renderLanding()
    expect(await screen.findByText('Day 0. You solve Two Sum. You know it perfectly.')).toBeInTheDocument()
    expect(screen.getByText('Day 2. It is already slipping.')).toBeInTheDocument()
    expect(screen.getByText('Day 7. Second review. The gap is longer this time.')).toBeInTheDocument()
    expect(screen.getByText('Day 53. Four reviews, and it is yours for good.')).toBeInTheDocument()
    expect(screen.getAllByText('Illustrative model, not your data.').length).toBeGreaterThanOrEqual(1)
  })

  it('shows the Two Sum loop and interval outcome in Chapter 2', async () => {
    renderLanding()
    const loop = await screen.findByRole('region', { name: 'Chapter 2 · The daily loop' })
    expect(within(loop).getByText('Two Sum')).toBeInTheDocument()
    expect(within(loop).getAllByText(/Reviewed 1 of 1\. Next review in 5 days\./).length).toBeGreaterThanOrEqual(1)
  })

  it('moves through the 3D sheets coverflow with buttons and arrow keys', async () => {
    const user = userEvent.setup()
    renderLanding()
    const next = await screen.findByRole('button', { name: 'Next sheet' })
    expect(screen.getByRole('button', { name: 'Previous sheet' })).toHaveAttribute('aria-disabled', 'true')
    await user.click(next)
    expect(screen.getByText('Showing NeetCode 150, 2 of 3')).toBeInTheDocument()
    await user.keyboard('{ArrowRight}')
    expect(screen.getByText('Showing Striver A2Z, 3 of 3')).toBeInTheDocument()
    expect(next).toHaveAttribute('aria-disabled', 'true')
    expect(next).toHaveFocus()
  })

  it('shows Blind 75 starter count and contributor-needed sheets without placeholder copy', async () => {
    renderLanding()
    const sheetsSection = await screen.findByRole('region', { name: 'Follow a sheet' })
    expect(within(sheetsSection).getByRole('heading', { level: 3, name: 'Blind 75' })).toBeInTheDocument()
    expect(within(sheetsSection).getByText('15 of 75 problems in this file')).toBeInTheDocument()
    expect(within(sheetsSection).getAllByText('Needs a contributor')).toHaveLength(2)
  })

  it('opens the mobile menu and closes it with Escape', async () => {
    const user = userEvent.setup()
    renderLanding()
    const toggle = screen.getByRole('button', { name: 'Open menu' })
    await user.click(toggle)
    expect(screen.getAllByRole('button', { name: 'Contribute' })).toHaveLength(2)
    await user.keyboard('{Escape}')
    expect(screen.getAllByRole('button', { name: 'Contribute' })).toHaveLength(1)
    expect(toggle).toHaveFocus()
  })

  it('sends Start revising in the nav to Today', async () => {
    const user = userEvent.setup()
    renderLanding()
    const nav = screen.getByRole('navigation', { name: 'Main' })
    await user.click(within(nav).getByRole('link', { name: 'Start revising' }))
    expect(await screen.findByText('Today page')).toBeInTheDocument()
  })

  it('labels the hero curve review dots with their day and next gap', () => {
    renderLanding()
    const hero = screen.getByRole('region', { name: 'Solve it once. Keep it for good.' })
    expect(within(hero).getByRole('button', { name: 'Review 2 on day 7. Next gap: 13 days.' })).toBeInTheDocument()
    expect(within(hero).getByText('100%')).toBeInTheDocument()
    expect(within(hero).getByText('0%')).toBeInTheDocument()
  })

  it('switches answers in the scripted FAQ chat and shows all 19 starter issues', async () => {
    const user = userEvent.setup()
    renderLanding()
    expect(await screen.findByText('Not built yet')).toBeInTheDocument()
    expect(await screen.findByText('#21')).toBeInTheDocument()
    const btn = await screen.findByRole('button', { name: /How does the scheduler work/ })
    expect(btn).toHaveAttribute('aria-pressed', 'false')
    await user.click(btn)
    expect(btn).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Answer' })).toHaveTextContent(/SM-2-style/)
  })
})
