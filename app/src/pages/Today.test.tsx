import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MockRepository } from '../data/mockRepository'
import { DAILY_REVIEW_LIMIT_KEY } from '../hooks/useDailyReviewLimit'
import { useFreshRepository } from '../test/freshRepository'
import Today from './Today'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

let repository: MockRepository

function renderToday() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <Today /> }])} />)
}

function cardTitle(card: HTMLElement): string {
  const labelId = card.getAttribute('aria-labelledby')
  if (labelId) {
    const labelEl = document.getElementById(labelId)
    if (labelEl?.textContent) return labelEl.textContent
  }
  return within(card).getByRole('heading').textContent ?? ''
}

function createDeferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('Today', () => {
  beforeEach(() => {
    repository = useFreshRepository()
    localStorage.clear()
  })

  it('lists due problems with the next interval on each rating button', async () => {
    renderToday()
    expect(await screen.findByText(/7 due today/)).toBeInTheDocument()
    const card = screen.getByRole('article', { name: 'Two Sum' })
    // Two Sum: interval 13, ease 2.5.
    expect(within(card).getByRole('button', { name: 'Again: 1 day' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Hard: 16 days' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Good: 33 days' })).toBeInTheDocument()
    expect(within(card).getByRole('button', { name: 'Easy: 42 days' })).toBeInTheDocument()
    expect(within(card).getByText('2 days overdue')).toBeInTheDocument()
  })

  it('removes a problem from Today once it is rated, and moves focus to the next card', async () => {
    const user = userEvent.setup()
    renderToday()
    const card = await screen.findByRole('article', { name: /Two Sum/ })
    expect(screen.getByText('0 of 7 reviewed')).toBeInTheDocument()
    await user.click(within(card).getByRole('button', { name: 'Good: 33 days' }))
    await waitFor(() => expect(screen.queryByRole('article', { name: /Two Sum/ })).not.toBeInTheDocument())
    expect(screen.getByText(/6 due today/)).toBeInTheDocument()
    expect(screen.getByText('1 of 7 reviewed')).toBeInTheDocument()
    expect(screen.getByText('Two Sum rated Good. Next review in 33 days.')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: /Coin Change/ })).toHaveFocus()
  })

  it('shows the empty state with the next review date when everything is rated', async () => {
    const user = userEvent.setup()
    renderToday()
    await screen.findByText(/7 due today/)
    for (let i = 0; i < 7; i += 1) {
      // Skip the card that is still fading out.
      const [first] = screen.getAllByRole('button', { name: /^Easy:/ }).filter((button) => !(button as HTMLButtonElement).disabled)
      if (!first) throw new Error('No enabled Easy button left.')
      await user.click(first)
      await waitFor(() => expect(screen.getByText(new RegExp(`${6 - i} due today`))).toBeInTheDocument())
    }
    // Valid Parentheses is the next seed problem, due tomorrow.
    expect(await screen.findByText('All caught up. Next review tomorrow.')).toBeInTheDocument()
  })

  it('invites you to add a problem when there are none', async () => {
    useFreshRepository({ seed: false })
    const user = userEvent.setup()
    renderToday()
    await user.click(await screen.findByRole('button', { name: 'Add problem' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    await user.type(within(dialog).getByLabelText('Title'), 'Climbing Stairs')
    await user.click(within(dialog).getByRole('radio', { name: /Struggled/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Add problem' }))
    expect(await screen.findByText('All caught up. Next review tomorrow.')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText('All caught up. Next review tomorrow.').closest('section')).toHaveFocus())
    expect(screen.getByText('Added Climbing Stairs. First review tomorrow.')).toBeInTheDocument()
  })

  it('suggests topics from logged problems when opening Add problem', async () => {
    const user = userEvent.setup()
    renderToday()
    await screen.findByText(/7 due today/)
    await user.click(screen.getByRole('button', { name: 'Add problem' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    const topicInput = within(dialog).getByRole('combobox', { name: 'Topic' })
    await user.click(topicInput)
    await user.type(topicInput, 'dyn')
    const option = within(dialog).getByRole('option', { name: 'dynamic programming' })
    await user.click(option)
    expect(topicInput).toHaveValue('dynamic programming')
  })

  it.each([
    { limit: 1, waiting: 6, firstTitles: ['Two Sum'] },
    { limit: 3, waiting: 4, firstTitles: ['Two Sum', 'Coin Change', 'Chef and Subarrays'] },
    { limit: 5, waiting: 2, firstTitles: ['Two Sum', 'Coin Change', 'Chef and Subarrays', 'Edit Distance', 'Longest Substring Without Repeating Characters'] },
  ])('caps Today to limit $limit with overdue priority and shows Daily limit reached when full', async ({ limit, waiting, firstTitles }) => {
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, String(limit))
    const beforeDue = new Map((await repository.listProblems()).map((p) => [p.id, p.dueOn]))
    const user = userEvent.setup()
    renderToday()

    expect(await screen.findByText(new RegExp(`${limit} due today`))).toBeInTheDocument()
    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(limit)
    expect(cards.map(cardTitle)).toEqual(firstTitles)
    expect(screen.getByText(`0 of ${limit} reviewed`)).toBeInTheDocument()

    const reviewedIds = new Set<string>()
    for (let i = 0; i < limit; i += 1) {
      const [first] = screen.getAllByRole('button', { name: /^Easy:/ }).filter((button) => !(button as HTMLButtonElement).disabled)
      if (!first) throw new Error('No enabled Easy button left.')
      const article = first.closest('article') as HTMLElement
      const title = cardTitle(article)
      const match = (await repository.listProblems()).find((p) => p.title === title)
      if (match) reviewedIds.add(match.id)
      await user.click(first)
      await waitFor(() => expect(screen.getByText(new RegExp(`${limit - 1 - i} due today`))).toBeInTheDocument())
    }

    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.getByText(new RegExp(`${waiting} problems waiting for tomorrow\\.`))).toBeInTheDocument()
    expect(screen.queryByText(/All caught up/i)).not.toBeInTheDocument()
    const summary = screen.getByRole('complementary', { name: 'Session summary' })
    expect(within(summary).getByText('Next due').nextElementSibling).toHaveTextContent('Tomorrow')
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Daily limit reached' }).closest('section')).toHaveFocus())

    // Unrated due problems keep their original dueOn dates untouched.
    const afterProblems = await repository.listProblems()
    for (const problem of afterProblems) {
      if (!reviewedIds.has(problem.id)) {
        expect(problem.dueOn).toBe(beforeDue.get(problem.id))
      }
    }
  })

  it('shows Daily limit reached immediately when zero capacity remains on load', async () => {
    const initial = await repository.listProblems()
    const [first, second, third] = initial
    if (!first || !second || !third) throw new Error('Expected at least 3 seeded problems.')
    // Rate 3 due problems so 4 remain due and 3 are reviewed today.
    await repository.reviewProblem(first.id, 4)
    await repository.reviewProblem(second.id, 4)
    await repository.reviewProblem(third.id, 4)
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')

    renderToday()
    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.getByText('4 problems waiting for tomorrow.')).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.queryByText(/All caught up/i)).not.toBeInTheDocument()
    const summary = screen.getByRole('complementary', { name: 'Session summary' })
    expect(within(summary).getByText('Next due').nextElementSibling).toHaveTextContent('Tomorrow')
    expect(screen.getByText('3 of 3 reviewed')).toBeInTheDocument()
  })

  it.each(['0', '-2', '2.5', '1e2', 'Infinity', 'NaN'])('treats invalid stored limit %p as unlimited', async (invalid) => {
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, invalid)
    renderToday()
    expect(await screen.findByText(/7 due today/)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(7)
  })

  it('waits for review history to load before showing the queue or due count', async () => {
    const realListReviews = repository.listReviews.bind(repository)
    const deferred = createDeferred<Awaited<ReturnType<typeof realListReviews>>>()
    vi.spyOn(repository, 'listReviews').mockReturnValueOnce(deferred.promise)

    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')
    renderToday()

    // While listReviews is pending, no queue cards or due-count header appear.
    await waitFor(() => expect(screen.queryByRole('article')).not.toBeInTheDocument())
    expect(screen.queryByText(/due today/i)).not.toBeInTheDocument()

    deferred.resolve(await realListReviews('2000-01-01'))
    expect(await screen.findByText(/3 due today/)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(3)
  })

  it('shows an error with retry when initial review history loading fails', async () => {
    const realListReviews = repository.listReviews.bind(repository)
    const spy = vi
      .spyOn(repository, 'listReviews')
      .mockRejectedValueOnce(new Error('Network down'))
      .mockImplementation((since) => realListReviews(since))

    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')
    const user = userEvent.setup()
    renderToday()

    expect(await screen.findByRole('alert')).toHaveTextContent('That didn’t go through. Check your connection and try again.')
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.queryByText(/due today/i)).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText(/3 due today/)).toBeInTheDocument()
    expect(screen.getAllByRole('article')).toHaveLength(3)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('does not flash an extra overflow card after rating while review history refetch is deferred (limit 3)', async () => {
    const realListReviews = repository.listReviews.bind(repository)
    const initialReviews = await realListReviews('2000-01-01')
    const deferredRefetch = createDeferred<typeof initialReviews>()
    vi.spyOn(repository, 'listReviews')
      .mockResolvedValueOnce(initialReviews)
      .mockReturnValueOnce(deferredRefetch.promise)

    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')
    const user = userEvent.setup()
    renderToday()

    expect(await screen.findByText(/3 due today/)).toBeInTheDocument()
    const twoSumCard = screen.getByRole('article', { name: /Two Sum/ })
    await user.click(within(twoSumCard).getByRole('button', { name: /^Easy:/ }))

    await waitFor(() => expect(screen.queryByRole('article', { name: /Two Sum/ })).not.toBeInTheDocument())
    // While the refetch is still pending, only the remaining 2 capped cards appear — never the 4th card.
    const visibleTitles = screen.getAllByRole('article').map(cardTitle)
    expect(visibleTitles).toEqual(['Coin Change', 'Chef and Subarrays'])
    expect(screen.queryByRole('article', { name: /Edit Distance/ })).not.toBeInTheDocument()
    expect(screen.getByText(/2 due today/)).toBeInTheDocument()
    expect(screen.getByText('1 of 3 reviewed')).toBeInTheDocument()

    deferredRefetch.resolve(await realListReviews('2000-01-01'))
    await waitFor(() => expect(screen.getByText(/2 due today/)).toBeInTheDocument())
    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByText('1 of 3 reviewed')).toBeInTheDocument()
  })

  it('shows Daily limit reached immediately after rating 3 cards at limit 3 while refetch is deferred', async () => {
    const realListReviews = repository.listReviews.bind(repository)
    const initialReviews = await realListReviews('2000-01-01')
    const d1 = createDeferred<typeof initialReviews>()
    const d2 = createDeferred<typeof initialReviews>()
    const d3 = createDeferred<typeof initialReviews>()
    vi.spyOn(repository, 'listReviews')
      .mockResolvedValueOnce(initialReviews)
      .mockReturnValueOnce(d1.promise)
      .mockReturnValueOnce(d2.promise)
      .mockReturnValueOnce(d3.promise)

    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')
    const user = userEvent.setup()
    renderToday()

    expect(await screen.findByText(/3 due today/)).toBeInTheDocument()
    for (let i = 0; i < 3; i += 1) {
      const [first] = screen.getAllByRole('button', { name: /^Easy:/ }).filter((button) => !(button as HTMLButtonElement).disabled)
      if (!first) throw new Error('No enabled Easy button left.')
      await user.click(first)
      await waitFor(() => expect(screen.getByText(new RegExp(`${2 - i} due today`))).toBeInTheDocument())
      expect(screen.queryByRole('article', { name: /Edit Distance/ })).not.toBeInTheDocument()
    }

    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.getByText('4 problems waiting for tomorrow.')).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()

    const latestReviews = await realListReviews('2000-01-01')
    d3.resolve(latestReviews)
    d2.resolve(latestReviews)
    d1.resolve(latestReviews)
    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.getByText('3 of 3 reviewed')).toBeInTheDocument()
  })

  it('shows Daily limit reached immediately after rating the only card at limit 1 while refetch is deferred', async () => {
    const realListReviews = repository.listReviews.bind(repository)
    const initialReviews = await realListReviews('2000-01-01')
    const deferredRefetch = createDeferred<typeof initialReviews>()
    vi.spyOn(repository, 'listReviews')
      .mockResolvedValueOnce(initialReviews)
      .mockReturnValueOnce(deferredRefetch.promise)

    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '1')
    const user = userEvent.setup()
    renderToday()

    const card = await screen.findByRole('article', { name: /Two Sum/ })
    await user.click(within(card).getByRole('button', { name: /^Easy:/ }))

    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.getByText('6 problems waiting for tomorrow.')).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
    expect(screen.queryByText(/All caught up/i)).not.toBeInTheDocument()

    deferredRefetch.resolve(await realListReviews('2000-01-01'))
    expect(await screen.findByRole('heading', { name: 'Daily limit reached' })).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it('does not consume daily capacity when a rating fails', async () => {
    vi.spyOn(repository, 'reviewProblem').mockRejectedValueOnce(new Error('Save failed'))
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '1')
    const user = userEvent.setup()
    renderToday()

    const card = await screen.findByRole('article', { name: /Two Sum/ })
    await user.click(within(card).getByRole('button', { name: /^Easy:/ }))

    expect(await within(card).findByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('article', { name: /Two Sum/ })).toBeInTheDocument()
    expect(screen.getByText(/1 due today/)).toBeInTheDocument()
    expect(screen.getByText('0 of 1 reviewed')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Daily limit reached' })).not.toBeInTheDocument()
  })
})
