import { describe, expect, it } from 'vitest'
import { formatDue, formatInterval } from './format'

describe('formatInterval', () => {
  it.each([
    [1, '1 day'],
    [6, '6 days'],
    [59, '59 days'],
    [60, '2 months'],
    [200, '7 months'],
    [365, '1 year'],
  ])('formats %i days as %s', (days, text) => {
    expect(formatInterval(days)).toBe(text)
  })
})

describe('formatDue', () => {
  it.each([
    ['2026-03-01', 'Today'],
    ['2026-03-02', 'Tomorrow'],
    ['2026-03-31', 'In 30 days'],
    ['2026-02-28', '1 day overdue'],
    ['2026-02-26', '3 days overdue'],
  ])('describes %s', (dueOn, text) => {
    expect(formatDue(dueOn, '2026-03-01')).toBe(text)
  })
})
