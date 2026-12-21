import { render, screen, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useFreshRepository } from '../test/freshRepository'
import Dashboard from './Dashboard'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

function renderDashboard() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <Dashboard /> }])} />)
}

const stat = (label: string) => screen.getByRole('heading', { name: label }).closest('section') as HTMLElement

describe('Dashboard', () => {
  beforeEach(() => {
    useFreshRepository()
  })

  it('shows the streak and weekly numbers from the sample data', async () => {
    renderDashboard()
    await screen.findByRole('heading', { name: 'Current streak' })
    // Sample reviews include a 7-day streak ending yesterday.
    expect(within(stat('Current streak')).getByText('7')).toBeInTheDocument()
    expect(within(stat('Current streak')).getByText('Review today to keep it')).toBeInTheDocument()
    expect(within(stat('Reviews this week')).getByText(/^[1-9]\d*$/)).toBeInTheDocument()
    expect(within(stat('Due this week')).getByText('18')).toBeInTheDocument()
    expect(within(stat('Problems total')).getByText('40')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Reviews per day over the last 14 days/ })).toBeInTheDocument()
  })

  it('lists topics by problem count and the weakest topics', async () => {
    renderDashboard()
    const topics = await screen.findByRole('heading', { name: 'Topics' })
    const topicList = within(topics.closest('section') as HTMLElement).getAllByRole('listitem')
    expect(topicList[0]).toHaveTextContent('arrays')
    expect(topicList[0]).toHaveTextContent('7 problems')
    const weakest = within(screen.getByRole('heading', { name: 'Weakest topics' }).closest('section') as HTMLElement).getAllByRole('listitem')
    // Hard and Again ratings count against a topic.
    expect(weakest.map((item) => item.textContent)).toEqual(
      expect.arrayContaining([expect.stringContaining('sliding window'), expect.stringContaining('dynamic programming')]),
    )
  })

  it('counts a streak longer than 30 days', async () => {
    const repository = useFreshRepository({ seed: false })
    const problem = await repository.addProblem({ title: 'A', platform: 'leetcode', difficulty: 'easy' }, 'okay')
    const now = new Date()
    // Log one review a day for 40 days by moving the repository's clock back.
    for (let daysAgo = 39; daysAgo >= 0; daysAgo -= 1) {
      const at = new Date(now)
      at.setDate(at.getDate() - daysAgo)
      ;(repository as unknown as { now: () => Date }).now = () => at
      await repository.reviewProblem(problem.id, 3)
    }
    renderDashboard()
    await screen.findByRole('heading', { name: 'Current streak' })
    expect(within(stat('Current streak')).getByText('40')).toBeInTheDocument()
  })

  it('invites you to log a problem when there are none', async () => {
    useFreshRepository({ seed: false })
    renderDashboard()
    expect(await screen.findByRole('link', { name: 'Add problem' })).toHaveAttribute('href', '/problems')
    expect(screen.getByRole('link', { name: 'Browse sheets' })).toHaveAttribute('href', '/sheets')
  })
})
