import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, isIsoDate, toLocalIsoDate } from './dates'

describe('dates', () => {
  it('formats the local date with zero padding', () => {
    expect(toLocalIsoDate(new Date(2026, 2, 5, 12))).toBe('2026-03-05')
  })

  it('accepts real dates and rejects impossible ones', () => {
    expect(isIsoDate('2028-02-29')).toBe(true)
    expect(isIsoDate('2027-02-29')).toBe(false)
    expect(isIsoDate('2026-13-01')).toBe(false)
    expect(isIsoDate('2026-1-01')).toBe(false)
  })

  it('adds and subtracts days across boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30') // a DST change date in Europe
  })

  it('counts days between dates', () => {
    expect(daysBetween('2026-01-30', '2026-02-02')).toBe(3)
    expect(daysBetween('2026-02-02', '2026-01-30')).toBe(-3)
  })

  it('rejects bad input', () => {
    expect(() => addDays('not a date', 1)).toThrow()
    expect(() => addDays('2026-01-01', 1.5)).toThrow()
  })
})
