import type { Problem } from '../../data'
import type { IsoDate } from '../../lib/dates'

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
  const query = filters.query.trim().toLowerCase()
  return problems.filter(
    (problem) =>
      (!query || problem.title.toLowerCase().includes(query) || problem.topic.includes(query)) &&
      (filters.platform === 'all' || problem.platform === filters.platform) &&
      (filters.topic === 'all' || problem.topic === filters.topic) &&
      (filters.difficulty === 'all' || problem.difficulty === filters.difficulty) &&
      (filters.due === 'all' || (filters.due === 'due' ? problem.dueOn <= today : problem.dueOn > today)),
  )
}
