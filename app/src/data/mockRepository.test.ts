import { describe, expect, it } from 'vitest'
import { addDays, toLocalIsoDate } from '../lib/dates'
import { MockRepository } from './mockRepository'
import { RepositoryError, type NewProblem } from './repository'
import { resolveDataSource } from './index'

const TODAY = '2026-03-10'
const NOW = new Date('2026-03-10T14:00:00Z')

function emptyRepo() {
  return new MockRepository({ seed: false, today: () => TODAY, now: () => NOW })
}

const twoSum: NewProblem = {
  title: '  Two Sum ',
  url: 'https://leetcode.com/problems/two-sum/',
  platform: 'leetcode',
  topic: 'Arrays',
  difficulty: 'easy',
}

async function expectError(promise: Promise<unknown>, code: RepositoryError['code']) {
  await expect(promise).rejects.toBeInstanceOf(RepositoryError)
  await expect(promise).rejects.toMatchObject({ code })
}

describe('MockRepository', () => {
  it('seeds overdue, due-today and upcoming problems relative to today', async () => {
    const repo = new MockRepository({ today: () => TODAY, now: () => NOW })
    const problems = await repo.listProblems()
    expect(problems.length).toBeGreaterThanOrEqual(8)
    expect(problems.some((p) => p.dueOn < TODAY)).toBe(true)
    expect(problems.some((p) => p.dueOn === TODAY)).toBe(true)
    expect(problems.some((p) => p.dueOn > TODAY)).toBe(true)
    // Overdue and due-today problems for Today.
    expect(problems.filter((p) => p.dueOn < TODAY)).toHaveLength(2)
    expect(problems.filter((p) => p.dueOn === TODAY)).toHaveLength(5)
    const reviews = await repo.listReviews('2026-03-01T00:00:00Z')
    expect(reviews.length).toBeGreaterThan(0)
    expect(reviews.every((r) => problems.some((p) => p.id === r.problemId))).toBe(true)
  })

  it('builds a seed history that matches each problem’s schedule', async () => {
    const repo = new MockRepository({ today: () => TODAY, now: () => NOW })
    const problems = await repo.listProblems()
    const reviews = await repo.listReviews('2000-01-01')
    for (const problem of problems) {
      const mine = reviews.filter((r) => r.problemId === problem.id)
      const last = mine.at(-1)
      if (!problem.lastRating) {
        expect(mine).toEqual([])
        expect(addDays(problem.solvedOn, problem.intervalDays)).toBe(problem.dueOn)
        continue
      }
      expect(last?.rating).toBe(problem.lastRating)
      expect(last?.intervalAfter).toBe(problem.intervalDays)
      expect(addDays(toLocalIsoDate(new Date(last?.reviewedAt ?? '')), problem.intervalDays)).toBe(problem.dueOn)
      expect(problem.solvedOn < toLocalIsoDate(new Date(last?.reviewedAt ?? ''))).toBe(true)
      expect(Date.parse(last?.reviewedAt ?? '')).toBeLessThan(NOW.getTime())
    }
  })

  it('adds a problem with the initial schedule and cleaned fields', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay')
    expect(added).toMatchObject({
      title: 'Two Sum',
      topic: 'arrays',
      solvedOn: TODAY,
      reps: 0,
      intervalDays: 2,
      ease: 2.5,
      dueOn: '2026-03-12',
    })
    expect(await repo.listProblems()).toHaveLength(1)
  })

  it('defaults the topic to general and respects a given solve date', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem({ title: 'A', platform: 'other', difficulty: 'hard', solvedOn: '2026-02-27' }, 'smooth')
    expect(added.topic).toBe('general')
    expect(added.dueOn).toBe('2026-03-03')
  })

  it('rejects invalid input with a clear message', async () => {
    const repo = emptyRepo()
    await expectError(repo.addProblem({ ...twoSum, title: '   ' }, 'okay'), 'validation')
    await expectError(repo.addProblem({ ...twoSum, url: 'leetcode.com/two-sum' }, 'okay'), 'validation')
    await expectError(repo.addProblem({ ...twoSum, url: 'javascript:alert(1)' }, 'okay'), 'validation')
    await expectError(repo.addProblem({ ...twoSum, platform: 'topcoder' as never }, 'okay'), 'validation')
    await expectError(repo.addProblem({ ...twoSum, solvedOn: '2026-02-30' }, 'okay'), 'validation')
    await expectError(repo.addProblem(twoSum, 'great' as never), 'validation')
    await expect(repo.addProblem({ ...twoSum, title: '' }, 'okay')).rejects.toThrow('Enter a title')
  })

  it('rejects a duplicate link, like the unique index in the database', async () => {
    const repo = emptyRepo()
    await repo.addProblem(twoSum, 'okay')
    await expectError(repo.addProblem({ ...twoSum, title: 'Copy' }, 'okay'), 'duplicate')
  })

  it('updates editable fields without touching the schedule', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay')
    const updated = await repo.updateProblem(added.id, { notes: 'hash map', difficulty: 'medium' })
    expect(updated).toMatchObject({ notes: 'hash map', difficulty: 'medium', dueOn: added.dueOn, ease: added.ease })
    await expectError(repo.updateProblem(added.id, { title: '' }), 'validation')
    await expectError(repo.updateProblem('missing', { title: 'x' }), 'not-found')
  })

  it('reviews a problem with the scheduler and logs the review', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay') // interval 2, ease 2.5
    const reviewed = await repo.reviewProblem(added.id, 3)
    expect(reviewed).toMatchObject({ reps: 1, intervalDays: 5, ease: 2.5, dueOn: '2026-03-15', lastRating: 3 })
    const reviews = await repo.listReviews('2026-03-10')
    expect(reviews).toEqual([
      expect.objectContaining({ problemId: added.id, rating: 3, intervalAfter: 5, reviewedAt: NOW.toISOString() }),
    ])
    await expectError(repo.reviewProblem(added.id, 7 as never), 'validation')
  })

  it('filters reviews by the since timestamp', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay')
    await repo.reviewProblem(added.id, 2)
    expect(await repo.listReviews('2026-03-11T00:00:00Z')).toEqual([])
    await expectError(repo.listReviews('soon'), 'validation')
  })

  it('treats a bare since-date as local midnight, not UTC midnight', async () => {
    // 00:30 on 10 March in Kolkata is still 9 March in UTC.
    const justAfterMidnight = new Date(2026, 2, 10, 0, 30)
    const repo = new MockRepository({ seed: false, today: () => TODAY, now: () => justAfterMidnight })
    const added = await repo.addProblem(twoSum, 'okay')
    await repo.reviewProblem(added.id, 3)
    expect(await repo.listReviews('2026-03-10')).toHaveLength(1)
    expect(await repo.listReviews('2026-03-11')).toHaveLength(0)
  })

  it('edits follow the database rules: undefined means no change, empty clears', async () => {
    const repo = emptyRepo()
    const first = await repo.addProblem({ ...twoSum, notes: 'hash map' }, 'okay')
    await repo.addProblem({ ...twoSum, title: 'Other', url: 'https://leetcode.com/problems/3sum/' }, 'okay')
    expect(await repo.updateProblem(first.id, { notes: undefined })).toMatchObject({ notes: 'hash map' })
    expect((await repo.updateProblem(first.id, { notes: '', url: '' })).notes).toBeUndefined()
    await expectError(repo.updateProblem(first.id, { url: 'https://leetcode.com/problems/3sum/' }), 'duplicate')
  })

  it('keeps sheet fields when a sheet problem is edited', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem({ ...twoSum, sheetSlug: 'blind75', sheetItemKey: 'two-sum' }, 'smooth')
    expect(await repo.updateProblem(added.id, { title: 'Two Sum (again)' })).toMatchObject({
      sheetSlug: 'blind75',
      sheetItemKey: 'two-sum',
    })
  })

  it('deletes a problem and its reviews', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay')
    await repo.reviewProblem(added.id, 4)
    await repo.deleteProblem(added.id)
    expect(await repo.listProblems()).toEqual([])
    expect(await repo.listReviews('2000-01-01')).toEqual([])
    await expectError(repo.deleteProblem(added.id), 'not-found')
  })

  it('returns copies, so callers cannot change stored data', async () => {
    const repo = emptyRepo()
    const added = await repo.addProblem(twoSum, 'okay')
    added.title = 'Changed'
    const [stored] = await repo.listProblems()
    expect(stored?.title).toBe('Two Sum')
  })

  it('keeps each user’s problems separate', async () => {
    const repo = new MockRepository({ today: () => TODAY, now: () => NOW })
    await repo.signUp('new@example.com', 'secret1')
    expect(await repo.getSession()).toMatchObject({ email: 'new@example.com' })
    expect(await repo.listProblems()).toEqual([])
    await expectError(repo.reviewProblem('seed-1', 3), 'not-found')
  })

  it('handles sign up, sign in and sign out', async () => {
    const repo = new MockRepository({ seed: false, signedIn: false })
    expect(await repo.getSession()).toBeNull()
    await expectError(repo.listProblems(), 'auth')
    await expectError(repo.signUp('not-an-email', 'secret1'), 'validation')
    await expectError(repo.signUp('a@example.com', '123'), 'validation')
    await repo.signUp('a@example.com', 'secret1')
    await repo.signOut()
    expect(await repo.getSession()).toBeNull()
    await expectError(repo.signIn('a@example.com', 'wrong-one'), 'auth')
    await repo.signIn('A@example.com', 'secret1')
    expect(await repo.getSession()).toMatchObject({ email: 'a@example.com' })
    await expectError(repo.signUp('a@example.com', 'secret1'), 'duplicate')
  })
  it('resets the demo user data back to the deterministic seed', async () => {
    const repo = new MockRepository({ today: () => TODAY, now: () => NOW })
    const before = await repo.listProblems()
    await repo.addProblem({ title: 'Extra Problem', platform: 'leetcode', difficulty: 'easy' }, 'okay')
    expect(await repo.listProblems()).toHaveLength(before.length + 1)
    repo.resetDemoData()
    expect(await repo.listProblems()).toHaveLength(before.length)
  })
})

describe('resolveDataSource', () => {
  it('defaults to mock and rejects unknown values', () => {
    expect(resolveDataSource(undefined)).toBe('mock')
    expect(resolveDataSource('')).toBe('mock')
    expect(resolveDataSource('supabase')).toBe('supabase')
    expect(() => resolveDataSource('firebase')).toThrow('VITE_DATA_SOURCE')
  })
})
