import { describe, expect, it } from 'vitest'
import { toLocalIsoDate } from './dates'
import { applyReview, initialSchedule, MAX_INTERVAL_DAYS, MIN_EASE, previewIntervals, RATINGS, type Rating } from './scheduler'

const base = { reps: 2, intervalDays: 10, ease: 2.5 }
const day = '2026-03-10'

describe('initialSchedule', () => {
  it('schedules a struggled solve for tomorrow with ease 2.3', () => {
    expect(initialSchedule('struggled', day)).toEqual({ reps: 0, intervalDays: 1, ease: 2.3, dueOn: '2026-03-11' })
  })

  it('schedules an okay solve in 2 days with ease 2.5', () => {
    expect(initialSchedule('okay', day)).toEqual({ reps: 0, intervalDays: 2, ease: 2.5, dueOn: '2026-03-12' })
  })

  it('schedules a smooth solve in 4 days with ease 2.6', () => {
    expect(initialSchedule('smooth', day)).toEqual({ reps: 0, intervalDays: 4, ease: 2.6, dueOn: '2026-03-14' })
  })
})

describe('applyReview, each rating', () => {
  it('Again resets reps, sets interval to 1 and lowers ease by 0.20', () => {
    expect(applyReview(base, 1, day)).toEqual({ reps: 0, intervalDays: 1, ease: 2.3, dueOn: '2026-03-11' })
  })

  it('Hard multiplies the interval by 1.2 and lowers ease by 0.15', () => {
    expect(applyReview(base, 2, day)).toEqual({ reps: 3, intervalDays: 12, ease: 2.35, dueOn: '2026-03-22' })
  })

  it('Good multiplies the interval by ease and keeps ease', () => {
    expect(applyReview(base, 3, day)).toEqual({ reps: 3, intervalDays: 25, ease: 2.5, dueOn: '2026-04-04' })
  })

  it('Easy multiplies the interval by ease x 1.3 and raises ease by 0.15', () => {
    // 10 x 2.5 x 1.3 = 32.5, which rounds to 33.
    expect(applyReview(base, 4, day)).toEqual({ reps: 3, intervalDays: 33, ease: 2.65, dueOn: '2026-04-12' })
  })

  it('Hard never drops the interval below 1 day', () => {
    expect(applyReview({ reps: 0, intervalDays: 1, ease: 2.5 }, 2, day).intervalDays).toBe(1)
  })

  it('Hard rounds to the nearest day', () => {
    expect(applyReview({ reps: 0, intervalDays: 2, ease: 2.5 }, 2, day).intervalDays).toBe(2) // 2.4
    expect(applyReview({ reps: 0, intervalDays: 5, ease: 2.5 }, 2, day).intervalDays).toBe(6) // 6.0
  })

  it('rounds exact halves up without floating point drift', () => {
    // 5 x 2.3 = 11.5 exactly; naive floating point maths can give 11.4999...
    expect(applyReview({ reps: 1, intervalDays: 5, ease: 2.3 }, 3, day).intervalDays).toBe(12)
  })

  it('keeps ease at two decimals after repeated changes', () => {
    let state = { reps: 0, intervalDays: 1, ease: 2.5 }
    for (const rating of [2, 4, 1, 2, 4, 4] as Rating[]) state = applyReview(state, rating, day)
    expect(state.ease).toBe(2.45) // 2.5 -.15 +.15 -.2 -.15 +.15 +.15
    expect(Math.round(state.ease * 100) / 100).toBe(state.ease)
  })

  it('does not mutate the input state', () => {
    const input = { ...base }
    applyReview(input, 4, day)
    expect(input).toEqual(base)
  })

  it('rejects an unknown rating', () => {
    expect(() => applyReview(base, 5 as Rating, day)).toThrow('Unknown rating')
  })
})

describe('applyReview, ease floor', () => {
  it('Again never takes ease below 1.3', () => {
    expect(applyReview({ ...base, ease: 1.4 }, 1, day).ease).toBe(MIN_EASE)
  })

  it('Hard never takes ease below 1.3', () => {
    expect(applyReview({ ...base, ease: 1.35 }, 2, day).ease).toBe(MIN_EASE)
  })

  it('stays at 1.3 when already at the floor', () => {
    expect(applyReview({ ...base, ease: 1.3 }, 1, day).ease).toBe(1.3)
    expect(applyReview({ ...base, ease: 1.3 }, 2, day).ease).toBe(1.3)
  })

  it('Good at the floor still schedules at least 1 day', () => {
    expect(applyReview({ reps: 0, intervalDays: 1, ease: 1.3 }, 3, day).intervalDays).toBe(1)
  })
})

describe('applyReview, interval cap', () => {
  it.each([
    [2, 310],
    [3, 300],
    [4, 200],
  ] as [Rating, number][])('rating %i from %i days is capped at 365', (rating, intervalDays) => {
    const next = applyReview({ reps: 5, intervalDays, ease: 2.5 }, rating, day)
    expect(next.intervalDays).toBe(MAX_INTERVAL_DAYS)
    expect(next.dueOn).toBe('2027-03-10')
  })

  it('stays at 365 once capped', () => {
    expect(applyReview({ reps: 9, intervalDays: 365, ease: 3 }, 3, day).intervalDays).toBe(365)
  })
})

describe('month and year boundaries', () => {
  it('rolls a review into the next month', () => {
    // 1 x 2.5 = 2.5, rounds to 3 days: Jan 30 + 3 = Feb 2.
    expect(applyReview({ reps: 0, intervalDays: 1, ease: 2.5 }, 3, '2026-01-30').dueOn).toBe('2026-02-02')
  })

  it('handles the end of February in a normal year', () => {
    expect(initialSchedule('smooth', '2027-02-26').dueOn).toBe('2027-03-02')
  })

  it('handles the end of February in a leap year', () => {
    expect(initialSchedule('smooth', '2028-02-26').dueOn).toBe('2028-03-01')
    expect(initialSchedule('struggled', '2028-02-28').dueOn).toBe('2028-02-29')
  })

  it('rolls into the next year', () => {
    expect(initialSchedule('struggled', '2026-12-31').dueOn).toBe('2027-01-01')
  })
})

describe('local calendar dates', () => {
  it('uses the local date, not the UTC date, just after local midnight', () => {
    // Tests run in Asia/Kolkata (UTC+5:30), set in vite.config.ts.
    const justAfterMidnight = new Date(2027, 0, 1, 0, 30)
    expect(justAfterMidnight.getTimezoneOffset()).toBe(-330)
    expect(justAfterMidnight.toISOString().slice(0, 10)).toBe('2026-12-31')

    const today = toLocalIsoDate(justAfterMidnight)
    expect(today).toBe('2027-01-01')
    expect(initialSchedule('okay', today).dueOn).toBe('2027-01-03')
  })
})

describe('previewIntervals', () => {
  it('matches applyReview for every rating', () => {
    const state = { reps: 2, intervalDays: 6, ease: 2.5 }
    const preview = previewIntervals(state)
    for (const rating of RATINGS) {
      expect(preview[rating]).toBe(applyReview(state, rating, '2026-03-01').intervalDays)
    }
    expect(preview).toEqual({ 1: 1, 2: 7, 3: 15, 4: 20 })
  })
})
