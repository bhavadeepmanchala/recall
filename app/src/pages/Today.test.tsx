import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useFreshRepository } from '../test/freshRepository'
import Today from './Today'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

function renderToday() {
  render(<RouterProvider router={createMemoryRouter([{ path: '/', element: <Today /> }])} />)
}

describe('Today', () => {
  beforeEach(() => {
    useFreshRepository()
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
})
