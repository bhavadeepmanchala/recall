import { describe, expect, it } from 'vitest'
import type { Problem } from '../data/repository'
import { findProblemForItem, loadSheets, parseSheet, SHEETS, SHEET_ERRORS, sheetProgress } from './sheets'

const valid = {
  slug: 'demo',
  name: 'Demo',
  author: 'Someone',
  source_url: '',
  items: [
    { key: 'two-sum', title: 'Two Sum', url: 'https://leetcode.com/problems/two-sum/', platform: 'leetcode', topic: 'Arrays', difficulty: 'easy' },
    { key: 'watermelon', title: 'Watermelon', url: 'https://codeforces.com/problemset/problem/4/A', platform: 'codeforces', topic: 'math', difficulty: 'easy' },
  ],
}

describe('parseSheet', () => {
  it('reads a valid sheet and lowercases topics', () => {
    const sheet = parseSheet(valid, 'demo.json')
    expect(sheet.items[0]).toMatchObject({ key: 'two-sum', topic: 'arrays' })
    expect(sheet.sourceUrl).toBeUndefined()
  })

  it.each([
    [{ ...valid, slug: 'Bad Slug' }, 'lowercase letters'],
    [{ ...valid, author: '' }, '"author"'],
    [{ ...valid, items: [] }, 'at least one'],
    [{ ...valid, items: [valid.items[0], valid.items[0]] }, 'used twice'],
    [{ ...valid, items: [{ ...valid.items[0], platform: 'kattis' }] }, 'unknown "platform"'],
    [{ ...valid, items: [{ ...valid.items[0], url: 'leetcode.com/x' }] }, 'https://'],
  ])('names the problem in a broken file (%#)', (raw, message) => {
    expect(() => parseSheet(raw, 'bad.json')).toThrow(message)
  })
})

describe('loadSheets', () => {
  it('keeps good files and reports bad ones by file name', () => {
    const result = loadSheets({ '/sheets/a.json': valid, '/sheets/b.json': { name: 'x' }, '/sheets/c.json': valid })
    expect(result.sheets).toHaveLength(1)
    expect(result.errors).toEqual(['b.json: add a "slug".', 'c.json: the slug "demo" is already used by another sheet.'])
  })

  it('loads the sheets shipped in the repo without errors', () => {
    expect(SHEET_ERRORS).toEqual([])
    expect(SHEETS.map((s) => s.slug)).toContain('blind75-sample')
  })
})

describe('progress', () => {
  const sheet = parseSheet(valid, 'demo.json')
  const logged: Problem = {
    id: 'p', title: 'Two Sum', url: 'https://LeetCode.com/problems/two-sum', platform: 'leetcode', topic: 'arrays', difficulty: 'easy',
    solvedOn: '2026-01-01', reps: 0, intervalDays: 2, ease: 2.5, dueOn: '2026-01-03',
  }

  it('counts an item as added when its link was logged earlier', () => {
    expect(findProblemForItem([logged], sheet, sheet.items[0] ?? sheet.items[1] ?? ({} as never))).toBe(logged)
    expect(sheetProgress([logged], sheet)).toEqual({ added: 1, total: 2 })
  })

  it('counts an item added from the sheet by its key', () => {
    const fromSheet = { ...logged, url: undefined, sheetSlug: 'demo', sheetItemKey: 'watermelon' }
    expect(sheetProgress([fromSheet], sheet)).toEqual({ added: 1, total: 2 })
  })
})
