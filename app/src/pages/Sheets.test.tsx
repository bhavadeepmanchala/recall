import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { MockRepository } from '../data/mockRepository'
import { SHEETS, sheetProgress } from '../lib/sheets'
import { useFreshRepository } from '../test/freshRepository'
import SheetDetail from './SheetDetail'
import Sheets from './Sheets'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

let repository: MockRepository
const sample = SHEETS.find((sheet) => sheet.slug === 'blind75-sample')

function renderAt(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/sheets', element: <Sheets /> },
      { path: '/sheets/:slug', element: <SheetDetail /> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

describe('Sheets', () => {
  beforeEach(() => {
    repository = useFreshRepository()
    localStorage.clear()
  })

  it('lists each sheet with progress against your problems', async () => {
    if (!sample) throw new Error('The sample sheet is missing.')
    const { added, total } = sheetProgress(await repository.listProblems(), sample)
    expect(added).toBeGreaterThan(0)
    renderAt('/sheets')
    expect(await screen.findByRole('heading', { level: 2, name: 'Blind 75' })).toBeInTheDocument()
    expect(screen.getByText('Starter file, 15 of 75')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Blind 75 progress' })).toHaveAttribute('aria-valuetext', `${added} of ${total} added`)
    expect(screen.getByRole('link', { name: 'Open sheet: Blind 75' })).toHaveAttribute('href', '/sheets/blind75-sample')
  })

  it('follows and unfollows a sheet, and remembers it', async () => {
    const user = userEvent.setup()
    renderAt('/sheets')
    await user.click(await screen.findByRole('button', { name: 'Follow sheet' }))
    expect(screen.getByText('Following')).toBeInTheDocument()
    expect(localStorage.getItem('recall:followed-sheet')).toBe('blind75-sample')
    const toggle = screen.getByRole('button', { name: 'Stop following' })
    expect(toggle).toHaveFocus()
    await user.click(toggle)
    expect(screen.getByRole('button', { name: 'Follow sheet' })).toHaveFocus()
  })

  it('adds a sheet item to your problems with one tap', async () => {
    const user = userEvent.setup()
    renderAt('/sheets/blind75-sample')
    const region = await screen.findByLabelText(/Problems in/)
    // Two Sum is already in the sample data, matched by its link.
    const twoSum = within(region).getByRole('link', { name: /^Two Sum/ }).closest('li') as HTMLElement
    expect(within(twoSum).getByText(/In your problems/)).toBeInTheDocument()

    const before = (await repository.listProblems()).length
    await user.click(within(region).getByRole('button', { name: 'Add to my problems: Contains Duplicate' }))
    const row = within(region).getByRole('link', { name: /^Contains Duplicate/ }).closest('li') as HTMLElement
    expect(await within(row).findByText(/In your problems/)).toHaveFocus()
    const problems = await repository.listProblems()
    expect(problems).toHaveLength(before + 1)
    expect(problems.find((p) => p.title === 'Contains Duplicate')).toMatchObject({ sheetSlug: 'blind75-sample', sheetItemKey: 'contains-duplicate', intervalDays: 2 })
  })

  it('shows a way back for an unknown sheet', () => {
    renderAt('/sheets/nope')
    expect(screen.getByRole('heading', { name: 'Sheet not found' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See all sheets' })).toHaveAttribute('href', '/sheets')
  })
})
