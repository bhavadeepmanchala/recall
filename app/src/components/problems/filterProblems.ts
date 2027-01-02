import type { Problem } from '../../data'
import type { IsoDate } from '../../lib/dates'
import { searchPattern } from '../../lib/search'

export type DueFilter = 'all' | 'due' | 'upcoming'

export interface Filters {
  query: string
  platform: string
  topic: string
  difficulty: string
  due: DueFilter
}

export const NO_FILTERS: Filters = { query: '', platform: 'all', topic: 'all', difficulty: 'all', due: 'all' }

export function filterProblems(problems: Problem[], filters: Filters, today: IsoDate): Problem[] {
  const pattern = searchPattern(filters.query)
  return problems.filter(
    (problem) =>
      (!pattern || [problem.title, problem.topic, problem.notes ?? ''].some((text) => pattern.test(text))) &&
      (filters.platform === 'all' || problem.platform === filters.platform) &&
      (filters.topic === 'all' || problem.topic === filters.topic) &&
      (filters.difficulty === 'all' || problem.difficulty === filters.difficulty) &&
      (filters.due === 'all' || (filters.due === 'due' ? problem.dueOn <= today : problem.dueOn > today)),
  )
}
