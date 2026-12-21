import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { filterProblems, NO_FILTERS } from '../components/problems/filterProblems'
import type { MockRepository } from '../data/mockRepository'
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

  it('closes the row menu with Escape and returns focus to its button', async () => {
    const user = userEvent.setup()
    renderProblems()
    await screen.findByText('40 problems logged')
    const button = screen.getByRole('button', { name: 'Actions for Two Sum' })
    await user.click(button)
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitem', { name: 'Delete' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })
})

describe('Problems on a wide screen', () => {
  it('shows a table with a column per field', async () => {
    useFreshRepository()
    vi.mocked(window.matchMedia).mockImplementation(
      (query: string) =>
        ({ matches: query.includes('min-width: 1024px'), media: query, addEventListener: () => {}, removeEventListener: () => {} }) as unknown as MediaQueryList,
    )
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
})
