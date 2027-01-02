import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { routes } from '../routes'
import { useFreshRepository } from '../test/freshRepository'
import {
  DAILY_REVIEW_LIMIT_KEY,
  parseDailyReviewLimit,
  readDailyReviewLimit,
  useDailyReviewLimit,
} from './useDailyReviewLimit'

vi.mock('../data', async (importOriginal) => (await import('../test/freshRepository')).mockDataModule(await importOriginal()))

function renderAppAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(<RouterProvider router={router} />)
  return router
}

function getTodayNavLink() {
  const nav = screen.getByRole('navigation', { name: 'Main' })
  return within(nav).getByRole('link', { name: 'Today' })
}

async function expectSidebarCount(expected: number) {
  await waitFor(() => {
    const link = getTodayNavLink()
    const matches = within(link).getAllByText(String(expected))
    expect(matches.length).toBeGreaterThanOrEqual(1)
  })
}

describe('useDailyReviewLimit', () => {
  beforeEach(() => {
    useFreshRepository()
    localStorage.clear()
  })

  afterEach(() => {
    localStorage.clear()
  })

  it('parses valid whole numbers from 1 and trims outer whitespace', () => {
    expect(parseDailyReviewLimit('1')).toBe(1)
    expect(parseDailyReviewLimit('3')).toBe(3)
    expect(parseDailyReviewLimit('5')).toBe(5)
    expect(parseDailyReviewLimit('42')).toBe(42)
    expect(parseDailyReviewLimit(' 3 ')).toBe(3)
    expect(parseDailyReviewLimit('\t5\n')).toBe(5)
  })

  it.each([
    null,
    undefined,
    '',
    '   ',
    '0',
    '00',
    '03',
    '-1',
    '-5',
    '2.5',
    '3.0',
    '1.',
    '1e2',
    '1E2',
    'Infinity',
    '-Infinity',
    'NaN',
    'abc',
    '3 problems',
    '9999999999999999999999',
  ])('treats %p as unlimited (null)', (raw) => {
    expect(parseDailyReviewLimit(raw)).toBeNull()
  })

  it('defaults to null and ignores invalid stored values', () => {
    expect(readDailyReviewLimit()).toBeNull()
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '0')
    expect(readDailyReviewLimit()).toBeNull()
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '2.5')
    expect(readDailyReviewLimit()).toBeNull()
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '03')
    expect(readDailyReviewLimit()).toBeNull()
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '5')
    expect(readDailyReviewLimit()).toBe(5)
  })

  it('persists valid limits, removes the key for unlimited/invalid, and notifies same-tab listeners', () => {
    const first = renderHook(() => useDailyReviewLimit())
    const second = renderHook(() => useDailyReviewLimit())
    expect(first.result.current[0]).toBeNull()
    expect(second.result.current[0]).toBeNull()

    act(() => first.result.current[1](3))
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBe('3')
    expect(first.result.current[0]).toBe(3)
    expect(second.result.current[0]).toBe(3)

    act(() => first.result.current[1](0))
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
    expect(first.result.current[0]).toBeNull()
    expect(second.result.current[0]).toBeNull()

    act(() => first.result.current[1](2.5))
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
    expect(first.result.current[0]).toBeNull()

    act(() => first.result.current[1](Number.POSITIVE_INFINITY))
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()

    act(() => first.result.current[1](Number.NaN))
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
  })

  it('reacts to storage events for this key and clear events, ignoring other keys', () => {
    const { result } = renderHook(() => useDailyReviewLimit())
    expect(result.current[0]).toBeNull()

    act(() => {
      localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '4')
      window.dispatchEvent(new StorageEvent('storage', { key: 'recall:other-key', newValue: '9' }))
    })
    // Unrelated key does not trigger subscriber update.
    expect(result.current[0]).toBeNull()

    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DAILY_REVIEW_LIMIT_KEY, newValue: '4' }))
    })
    expect(result.current[0]).toBe(4)

    act(() => {
      localStorage.clear()
      window.dispatchEvent(new StorageEvent('storage', { key: null }))
    })
    expect(result.current[0]).toBeNull()
  })

  it('keeps the session value when localStorage is blocked', () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError')
    })

    const { result } = renderHook(() => useDailyReviewLimit())
    expect(result.current[0]).toBeNull()

    act(() => result.current[1](3))
    expect(result.current[0]).toBe(3)

    act(() => result.current[1](null))
    expect(result.current[0]).toBeNull()

    getItemSpy.mockRestore()
    setItemSpy.mockRestore()
    removeItemSpy.mockRestore()
    // Reset fallback cleanly via storage event so later tests read storage normally.
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: DAILY_REVIEW_LIMIT_KEY, newValue: null }))
    })
  })

  it('updates Settings persistence, inline hints, and the sidebar count immediately', async () => {
    const user = userEvent.setup()
    renderAppAt('/settings')

    expect(screen.getByRole('heading', { name: 'Daily review limit' })).toBeInTheDocument()
    const input = screen.getByLabelText('Problems per day')
    expect(input).toHaveAttribute('type', 'text')
    expect(input).toHaveAttribute('inputmode', 'numeric')
    expect(input).toHaveValue('')
    expect(screen.getByText('Unlimited. All due problems appear on Today.')).toBeInTheDocument()
    await expectSidebarCount(7)

    await user.type(input, '3')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBe('3')
    expect(screen.getByText('Showing up to 3 problems per day. Overflow rolls over to tomorrow.')).toBeInTheDocument()
    await expectSidebarCount(3)

    await user.clear(input)
    await user.type(input, '1')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBe('1')
    expect(screen.getByText('Showing up to 1 problem per day. Overflow rolls over to tomorrow.')).toBeInTheDocument()
    await expectSidebarCount(1)

    await user.clear(input)
    await user.type(input, '2.5')
    expect(input).toHaveValue('2.5')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
    expect(screen.getByText('Enter a whole number of 1 or more. Treated as unlimited.')).toBeInTheDocument()
    await expectSidebarCount(7)

    await user.clear(input)
    await user.type(input, '0')
    expect(input).toHaveValue('0')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
    expect(screen.getByText('Enter a whole number of 1 or more. Treated as unlimited.')).toBeInTheDocument()
    await expectSidebarCount(7)

    await user.clear(input)
    await user.type(input, '5')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBe('5')
    await expectSidebarCount(5)

    await user.click(screen.getByRole('button', { name: 'Unlimited' }))
    expect(input).toHaveValue('')
    expect(localStorage.getItem(DAILY_REVIEW_LIMIT_KEY)).toBeNull()
    expect(screen.getByText('Unlimited. All due problems appear on Today.')).toBeInTheDocument()
    await expectSidebarCount(7)
  })

  it('keeps sidebar count in sync after reviewing problems and changing limit', async () => {
    localStorage.setItem(DAILY_REVIEW_LIMIT_KEY, '3')
    const user = userEvent.setup()
    const router = renderAppAt('/today')

    expect(await screen.findByText(/3 due today/)).toBeInTheDocument()
    await expectSidebarCount(3)

    // Rate 2 of the 3 allowed cards.
    for (let i = 0; i < 2; i += 1) {
      const [first] = screen.getAllByRole('button', { name: /^Easy:/ }).filter((button) => !(button as HTMLButtonElement).disabled)
      if (!first) throw new Error('No enabled Easy button left.')
      await user.click(first)
      await waitFor(() => expect(screen.getByText(new RegExp(`${2 - i} due today`))).toBeInTheDocument())
    }
    await expectSidebarCount(1)

    await act(async () => {
      await router.navigate('/settings')
    })
    const input = screen.getByLabelText('Problems per day')
    await user.clear(input)
    await user.type(input, '2')
    await expectSidebarCount(0)
  })
})
