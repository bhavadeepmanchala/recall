import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { filterProblems, NO_FILTERS } from '../components/problems/filterProblems'
import type { MockRepository } from '../data/mockRepository'
import { RepositoryError } from '../data/repository'
import { useFreshRepository } from '../test/freshRepository'
import Problems from './Problems'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

let repository: MockRepository

function renderProblems() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <Problems /> }])} />)
}

const list = () => screen.getByRole('list', { name: /Your problems/ })
const rows = () => within(list()).getAllByRole('listitem')
const firstRow = () => rows()[0] ?? document.body

describe('Problems', () => {
  beforeEach(() => {
    repository = useFreshRepository()
  })

  it('lists every problem, soonest review first', async () => {
    renderProblems()
    expect(await screen.findByText('40 problems logged')).toBeInTheDocument()
    expect(rows()).toHaveLength(40)
    expect(within(firstRow()).getByText('Two Sum')).toBeInTheDocument()
    expect(within(firstRow()).getByText('2 days overdue')).toBeInTheDocument()
  })

  it('searches and filters, and clears the filters', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.type(screen.getByLabelText('Search problems'), 'trees')
    // Rows that no longer match fade out before they leave the list.
    await waitFor(() => expect(rows()).toHaveLength(2))
    expect(screen.getByText('Showing 2 of 40')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Next review' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Due now' }))
    expect(screen.getByText('No problems match these filters.')).toBeInTheDocument()
    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0] ?? document.body)
    expect(rows()).toHaveLength(40)
    await user.click(screen.getByRole('button', { name: 'Platform' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Codeforces' }))
    await waitFor(() => expect(rows()).toHaveLength(5))
  })

  it('adds a problem and shows a field error first if the title is missing', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: 'Add problem' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    await user.click(within(dialog).getByRole('button', { name: 'Add problem' }))
    expect(within(dialog).getByText('Enter a title for the problem.')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Title')).toHaveFocus()

    await user.type(within(dialog).getByLabelText('Title'), 'Container With Most Water')
    await user.type(within(dialog).getByLabelText('Link'), 'https://leetcode.com/problems/container-with-most-water/')
    await user.type(within(dialog).getByLabelText('Topic'), 'Greedy')
    await user.click(within(dialog).getByRole('radio', { name: /Smooth/ }))
    await user.click(within(dialog).getByRole('button', { name: 'Add problem' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getByText('41 problems logged')).toBeInTheDocument()
    const added = (await repository.listProblems()).find((p) => p.title === 'Container With Most Water')
    expect(added).toMatchObject({ topic: 'greedy', intervalDays: 4, ease: 2.6 })
  })

  it('shows the repository’s message when a link is already logged', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: 'Add problem' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    await user.type(within(dialog).getByLabelText('Title'), 'Two Sum again')
    await user.type(within(dialog).getByLabelText('Link'), 'https://leetcode.com/problems/two-sum/')
    await user.click(within(dialog).getByRole('button', { name: 'Add problem' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('You already logged this link as “Two Sum”.')
  })

  it('edits a problem from the row menu', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: 'Actions for Watermelon' }))
    await user.click(screen.getByRole('menuitem', { name: 'Edit' }))
    const dialog = screen.getByRole('dialog', { name: 'Edit problem' })
    expect(within(dialog).getByLabelText('Title')).toHaveValue('Watermelon')
    await user.clear(within(dialog).getByLabelText('Notes'))
    await user.type(within(dialog).getByLabelText('Notes'), 'Parity check.')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    const saved = (await repository.listProblems()).find((p) => p.title === 'Watermelon')
    expect(saved?.notes).toBe('Parity check.')
  })

  it('deletes a problem after confirming', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: 'Actions for Coin Change' }))
    await user.click(screen.getByRole('menuitem', { name: 'Delete' }))
    const dialog = screen.getByRole('dialog', { name: 'Delete Coin Change?' })
    await user.click(within(dialog).getByRole('button', { name: 'Delete problem' }))
    await waitFor(() => expect(screen.queryByText('Coin Change')).not.toBeInTheDocument())
    expect(screen.getByText('39 problems logged')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Problems' })).toHaveFocus()
  })

  async function openHistory(user: ReturnType<typeof userEvent.setup>, title: string) {
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: `Actions for ${title}` }))
    await user.click(screen.getByRole('menuitem', { name: 'Review history' }))
    const dialog = screen.getByRole('dialog', { name: 'Review history' })
    await waitFor(() => expect(within(dialog).queryByRole('list') ?? within(dialog).queryByText('No reviews yet.')).toBeInTheDocument())
    return dialog
  }
  const find = async (title: string) => (await repository.listProblems()).find((p) => p.title === title)

  it('changes a past rating and rebuilds the schedule', async () => {
    const user = userEvent.setup()
    const dialog = await openHistory(user, 'Coin Change') // struggled, then Hard, Again
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(2)
    await user.click(within(dialog).getByRole('button', { name: /^Edit Again on / }))
    expect(within(dialog).getByLabelText('Rating')).toHaveFocus()
    expect(within(dialog).queryByText('How did the first solve feel?')).not.toBeInTheDocument()
    await user.selectOptions(within(dialog).getByLabelText('Rating'), 'Easy')
    await user.click(within(dialog).getByRole('button', { name: 'Save rating' }))
    expect(await within(dialog).findByRole('button', { name: /^Edit Easy on / })).toHaveFocus()
    expect(await find('Coin Change')).toMatchObject({ reps: 2, lastRating: 4 })
  })

  it('deletes every review after confirming, back to the first schedule', async () => {
    const user = userEvent.setup()
    const dialog = await openHistory(user, 'Coin Change')
    await user.click(within(dialog).getByRole('button', { name: /^Delete Hard on / }))
    expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus()
    await user.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(2)

    await user.click(within(dialog).getByRole('button', { name: /^Delete Hard on / }))
    await user.click(within(dialog).getByRole('button', { name: 'Delete review' }))
    await waitFor(() => expect(within(dialog).getAllByRole('listitem')).toHaveLength(1))
    await user.click(within(dialog).getByRole('button', { name: /^Delete Again on / }))
    await user.click(within(dialog).getByRole('button', { name: 'Delete review' }))
    expect(await within(dialog).findByText('No reviews yet.')).toBeInTheDocument()
    expect(await find('Coin Change')).toMatchObject({ reps: 0, intervalDays: 1, ease: 2.3, lastRating: undefined })
  })

  it('asks how the first solve felt when the history doesn’t show it', async () => {
    const list = repository.listProblems.bind(repository)
    // An older problem whose saved schedule fits none of the three choices.
    const older = { initialConfidence: undefined, ease: 1.99 }
    vi.spyOn(repository, 'listProblems').mockImplementation(async () =>
      (await list()).map((p) => (p.title === 'Coin Change' ? { ...p, ...older } : p)),
    )
    const edit = vi.spyOn(repository, 'editReview')
    const user = userEvent.setup()
    const dialog = await openHistory(user, 'Coin Change')
    await user.click(within(dialog).getByRole('button', { name: /^Edit Again on / }))
    await user.click(within(dialog).getByRole('button', { name: 'Save rating' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('Choose how the first solve felt.')
    expect(edit).not.toHaveBeenCalled()
    await user.click(within(dialog).getByRole('radio', { name: 'Smooth' }))
    await user.click(within(dialog).getByRole('button', { name: 'Save rating' }))
    await waitFor(() => expect(edit).toHaveBeenCalledWith(expect.any(String), expect.any(String), 1, 'smooth'))
  })

  it('keeps the form open with the message when saving fails', async () => {
    vi.spyOn(repository, 'deleteReview').mockRejectedValue(new RepositoryError('not-found', 'This review history changed.'))
    const user = userEvent.setup()
    const dialog = await openHistory(user, 'Coin Change')
    await user.click(within(dialog).getByRole('button', { name: /^Delete Hard on / }))
    await user.click(within(dialog).getByRole('button', { name: 'Delete review' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This review history changed.')
    expect(within(dialog).getByRole('button', { name: 'Delete review' })).toBeEnabled()
  })

  it('closes the row menu with Escape and returns focus to its button', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    const button = screen.getByRole('button', { name: 'Actions for Two Sum' })
    await user.click(button)
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Review history' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it('suggests topics from logged problems when opening Add problem', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByRole('button', { name: 'Add problem' }))
    const dialog = screen.getByRole('dialog', { name: 'Add problem' })
    const topicInput = within(dialog).getByRole('combobox', { name: 'Topic' })
    await user.click(topicInput)
    await user.type(topicInput, 'dyn')
    const option = within(dialog).getByRole('option', { name: 'dynamic programming' })
    await user.click(option)
    expect(topicInput).toHaveValue('dynamic programming')
  })
})

function wideScreen() {
  vi.mocked(window.matchMedia).mockImplementation(
    (query: string) =>
      ({ matches: query.includes('min-width: 1024px'), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
  )
}

describe.each([
  { layout: 'cards', wide: false },
  { layout: 'table', wide: true },
])('searching in the $layout', ({ wide }) => {
  const marks = () => [...document.querySelectorAll('mark')].map((mark) => mark.textContent)

  beforeEach(() => {
    repository = useFreshRepository()
  })

  async function search(query: string, notes?: string) {
    if (notes) {
      const twoSum = (await repository.listProblems()).find((p) => p.title === 'Two Sum')
      await repository.updateProblem(twoSum?.id ?? '', { notes })
    }
    if (wide) wideScreen()
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    await user.click(screen.getByLabelText('Search problems'))
    await user.paste(query)
  }

  it('shows and highlights the part of the notes that matches, in any case', async () => {
    await search('VALUE TO')
    expect(screen.getByText('Showing 1 of 40')).toBeInTheDocument()
    await waitFor(() => expect(marks()).toEqual(['value to']))
    expect(screen.getByText('value to').closest('p')).toHaveTextContent('Notes: Hash map of value to index, one pass.')
  })

  it('highlights the title and keeps the new tab hint for screen readers', async () => {
    await search('two su')
    await waitFor(() => expect(marks()).toEqual(['Two Su']))
    expect(screen.getByText('Two Su').closest('a')).toHaveTextContent(/^Two Sum \(opens in a new tab\)$/)
    expect(screen.queryByText('Notes:')).not.toBeInTheDocument()
  })

  it('searches special characters as typed', async () => {
    await search('a[i] + c++ (.*)', 'Keep a[i] + c++ (.*) in mind')
    expect(screen.getByText('Showing 1 of 40')).toBeInTheDocument()
    expect(marks()).toEqual(['a[i] + c++ (.*)'])
  })

  it('shows HTML in the notes as plain text', async () => {
    await search('<img', 'Draw <img src=x onerror=alert(1)> first')
    expect(marks()).toEqual(['<img'])
    expect(document.querySelector('img')).toBeNull()
    expect(screen.getByText('<img').closest('p')).toHaveTextContent('Draw <img src=x onerror=alert(1)> first')
  })

  it('shows no notes and no highlight without a search', async () => {
    await search('   ')
    expect(marks()).toEqual([])
    expect(screen.queryByText('Notes:')).not.toBeInTheDocument()
  })
})

describe('Problems on a wide screen', () => {
  it('shows a table with a column per field', async () => {
    useFreshRepository()
    wideScreen()
    renderProblems()
    const table = await screen.findByRole('table', { name: /Your problems/ })
    expect(within(table).getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Problem', 'Platform', 'Topic', 'Difficulty', 'Next review', 'Reps', 'Actions'])
    expect(within(table).getAllByRole('row')).toHaveLength(41)
    expect(within(table).getByRole('button', { name: 'Actions for Two Sum' })).toBeInTheDocument()
  })
})

describe('filterProblems', () => {
  it('matches the title case-insensitively', async () => {
    const all = await useFreshRepository().listProblems()
    expect(filterProblems(all, { ...NO_FILTERS, query: 'COIN' }, '2026-01-01').map((p) => p.title)).toEqual(['Coin Change'])
  })

  it('matches the notes, and problems without notes don’t get in the way', async () => {
    const all = await useFreshRepository().listProblems()
    expect(all.some((p) => p.notes === undefined)).toBe(true)
    expect(filterProblems(all, { ...NO_FILTERS, query: 'INDEGREE' }, '2026-01-01').map((p) => p.notes)).toEqual(['Kahn’s algorithm with indegree queue.'])
    expect(filterProblems(all, { ...NO_FILTERS, query: 'undefined' }, '2026-01-01')).toEqual([])
  })
})
