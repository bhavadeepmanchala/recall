import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import { filterProblems, NO_FILTERS, type DueFilter, type Filters } from '../components/problems/filterProblems'
import { Highlight } from '../components/problems/Highlight'
import { ProblemDialog } from '../components/problems/ProblemDialog'
import { ReviewHistoryDialog } from '../components/problems/ReviewHistoryDialog'
import { Badge, Button, Card, Dialog, DifficultyBadge, EmptyState, FilterPopover, Input, Menu, PlatformBadge, SkeletonBlock } from '../components/ui'
import { DIFFICULTIES, PLATFORM_LABELS, PLATFORMS, type Difficulty, type Problem } from '../data'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { useAuth } from '../hooks/useAuth'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useProblems } from '../hooks/useProblems'
import { useToast } from '../hooks/useToast'
import { useToday } from '../hooks/useToday'
import { cn } from '../lib/cn'
import type { IsoDate } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatDate, formatDue } from '../lib/format'
import { matchSnippet, searchPattern } from '../lib/search'

type SortKey = 'title' | 'platform' | 'topic' | 'difficulty' | 'dueOn' | 'reps'
type SortDir = 'asc' | 'desc'

const DIFFICULTY_RANK: Record<Difficulty, number> = { easy: 0, medium: 1, hard: 2 }

const platformOptions = [{ value: 'all', label: 'All platforms' }, ...PLATFORMS.map((value) => ({ value, label: PLATFORM_LABELS[value] }))]
const difficultyOptions = [
  { value: 'all', label: 'All difficulties' },
  ...DIFFICULTIES.map((value) => ({ value, label: value[0]?.toUpperCase() + value.slice(1) })),
]
const dueOptions = [
  { value: 'all', label: 'Any time' },
  { value: 'due', label: 'Due now' },
  { value: 'upcoming', label: 'Coming up' },
]

const rowMotion = {
  initial: { opacity: 0, y: -4 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0 },
  transition: { duration: 0.16, ease: 'easeOut' },
} as const

function sortList(list: Problem[], key: SortKey, dir: SortDir): Problem[] {
  const factor = dir === 'asc' ? 1 : -1
  return [...list].sort((a, b) => {
    let cmp: number
    if (key === 'title') cmp = a.title.localeCompare(b.title)
    else if (key === 'platform') cmp = PLATFORM_LABELS[a.platform].localeCompare(PLATFORM_LABELS[b.platform])
    else if (key === 'topic') cmp = a.topic.localeCompare(b.topic)
    else if (key === 'difficulty') cmp = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty]
    else if (key === 'reps') cmp = a.reps - b.reps
    else cmp = a.dueOn.localeCompare(b.dueOn)
    return (cmp || a.title.localeCompare(b.title)) * factor
  })
}

function ProblemTitle({ problem, pattern }: { problem: Problem; pattern: RegExp | null }) {
  const title = <Highlight text={problem.title} pattern={pattern} />
  if (!problem.url) return <span className="font-medium [overflow-wrap:anywhere]">{title}</span>
  return (
    <a href={problem.url} target="_blank" rel="noreferrer" className="rounded-input font-medium [overflow-wrap:anywhere] underline-offset-4 hover:text-highlight hover:underline">
      {title}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

/** The part of the notes that matches the search. Shows nothing when the notes don't match. */
function NotesMatch({ problem, pattern }: { problem: Problem; pattern: RegExp | null }) {
  const snippet = pattern && problem.notes ? matchSnippet(problem.notes, pattern) : null
  if (!snippet) return null
  return (
    <p className="line-clamp-2 max-w-[44ch] text-xs text-muted lg:min-w-[16ch] [overflow-wrap:anywhere]">
      <span className="sr-only">Notes: </span>
      <Highlight text={snippet} pattern={pattern} />
    </p>
  )
}

function DueText({ problem, today }: { problem: Problem; today: IsoDate }) {
  return (
    <time dateTime={problem.dueOn} title={formatDate(problem.dueOn)} className={cn('tabular', problem.dueOn <= today ? 'font-medium text-highlight' : 'text-muted')}>
      {formatDue(problem.dueOn, today)}
    </time>
  )
}

function SortHeader({
  label,
  column,
  activeKey,
  dir,
  onToggle,
}: {
  label: string
  column: SortKey
  activeKey: SortKey
  dir: SortDir
  onToggle: (column: SortKey) => void
}) {
  const active = activeKey === column
  return (
    <th scope="col" aria-sort={active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'} className="px-4 py-3 font-medium">
      <button
        type="button"
        onClick={() => onToggle(column)}
        className={cn(
          'inline-flex items-center gap-1.5 rounded-input text-left transition-colors duration-150 hover:text-text',
          active ? 'text-text' : 'text-muted',
        )}
      >
        <span>{label}</span>
        <svg aria-hidden="true" viewBox="0 0 12 12" className={cn('size-3 transition-transform duration-150', active ? 'opacity-100' : 'opacity-35', active && dir === 'desc' && 'rotate-180')}>
          <path d="M3 7.5L6 4.5l3 3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </th>
  )
}

export default function Problems() {
  const { mode } = useAuth()
  const { problems, loadError, reload, add, update, remove, editReview, deleteReview } = useProblems()
  const [searchParams, setSearchParams] = useSearchParams()
  const initialTopic = searchParams.get('topic') ?? 'all'
  const [filters, setFilters] = useState<Filters>(() => ({ ...NO_FILTERS, topic: initialTopic }))
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: 'dueOn', dir: 'asc' })
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState<Problem | null>(null)
  const [historyId, setHistoryId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<Problem | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletePending, setDeletePending] = useState(false)
  const [announcement, announce] = useAnnouncer()
  const { showToast } = useToast()
  const focusHeading = useRef(false)
  const desktop = useMediaQuery('(min-width: 1024px)')
  const today = useToday()

  // Looked up by id, so the dialog sees the new schedule after a change.
  const historyOf = problems?.find((p) => p.id === historyId)

  const topics = useMemo(() => [...new Set((problems ?? []).map((p) => p.topic))].sort(), [problems])
  const topicValues = filters.topic !== 'all' && !topics.includes(filters.topic) ? [...topics, filters.topic] : topics
  const topicOptions = [{ value: 'all', label: 'All topics' }, ...topicValues.map((value) => ({ value, label: value }))]
  const pattern = useMemo(() => searchPattern(filters.query), [filters.query])
  const filteredList = useMemo(() => (problems ? filterProblems(problems, filters, today) : []), [problems, filters, today])
  const visible = useMemo(() => sortList(filteredList, sort.key, sort.dir), [filteredList, sort])
  const filtered = JSON.stringify(filters) !== JSON.stringify(NO_FILTERS)

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => {
    setFilters((current) => ({ ...current, [key]: value }))
    if (key === 'topic' && searchParams.has('topic')) {
      const next = new URLSearchParams(searchParams)
      next.delete('topic')
      setSearchParams(next, { replace: true })
    }
  }

  const clearAllFilters = () => {
    setFilters(NO_FILTERS)
    if (searchParams.has('topic')) {
      const next = new URLSearchParams(searchParams)
      next.delete('topic')
      setSearchParams(next, { replace: true })
    }
  }

  const toggleSort = (key: SortKey) => {
    setSort((current) => (current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'asc' }))
  }

  useEffect(() => {
    if (!focusHeading.current) return
    document.getElementById('problems-heading')?.focus()
    focusHeading.current = false
  })

  const confirmDelete = async () => {
    if (!deleting) return
    setDeletePending(true)
    setDeleteError(null)
    try {
      await remove(deleting.id)
      const message = `Deleted ${deleting.title}.`
      announce(message)
      showToast(message)
      focusHeading.current = true
      setDeleting(null)
    } catch (cause) {
      setDeleteError(errorMessage(cause))
    } finally {
      setDeletePending(false)
    }
  }

  const reportHistoryChange = (what: string, updated: Problem) => {
    const message = `${what} Next review ${formatDue(updated.dueOn, today).toLowerCase()}.`
    announce(message)
    showToast(message)
  }

  const menuFor = (problem: Problem) => (
    <Menu
      label={`Actions for ${problem.title}`}
      items={[
        { label: 'Edit', onSelect: () => setEditing(problem) },
        { label: 'Review history', onSelect: () => setHistoryId(problem.id) },
        {
          label: 'Delete',
          onSelect: () => {
            setDeleteError(null)
            setDeleting(problem)
          },
        },
      ]}
    />
  )

  return (
    <>
      <PageHeader
        title="Problems"
        id="problems-heading"
        badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}
        actions={problems && problems.length > 0 ? <Button onClick={() => setAdding(true)}>Add problem</Button> : undefined}
      >
        {problems && <span className="tabular">{problems.length === 1 ? '1 problem logged' : `${problems.length} problems logged`}</span>}
      </PageHeader>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {loadError && (
        <Card className="flex max-w-prose flex-col items-start gap-3">
          <p role="alert" className="text-sm text-error">
            {loadError}
          </p>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </Card>
      )}

      {!problems && !loadError && <SkeletonBlock rows={5} />}

      {problems && problems.length === 0 && (
        <EmptyState
          message="Add the last problem you solved and Recall will schedule its first review."
          action={<Button onClick={() => setAdding(true)}>Add problem</Button>}
        />
      )}

      {problems && problems.length > 0 && (
        <div className="flex flex-col gap-5">
          {/* Borderless compact filter bar directly over the table */}
          <div role="search" aria-label="Filter problems" className="flex flex-col gap-3">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
              <div className="min-w-0 flex-1">
                <Input
                  label="Search problems"
                  type="search"
                  placeholder="Title, topic or notes"
                  value={filters.query}
                  onChange={(event) => set('query', event.target.value)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2 pb-0.5">
                <FilterPopover label="Platform" value={filters.platform} options={platformOptions} onChange={(v) => set('platform', v)} />
                <FilterPopover label="Topic" value={filters.topic} options={topicOptions} onChange={(v) => set('topic', v)} />
                <FilterPopover label="Difficulty" value={filters.difficulty} options={difficultyOptions} onChange={(v) => set('difficulty', v)} />
                <FilterPopover label="Next review" value={filters.due} options={dueOptions} onChange={(v) => set('due', v as DueFilter)} />
              </div>
            </div>

            {filtered && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
                <p aria-live="polite" className="tabular">
                  {`Showing ${visible.length} of ${problems.length}`}
                </p>
                <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                  Clear filters
                </Button>
              </div>
            )}
          </div>

          {visible.length === 0 && (
            <Card className="flex max-w-prose flex-col items-start gap-3">
              <p>No problems match these filters.</p>
              <Button variant="secondary" onClick={clearAllFilters}>
                Clear filters
              </Button>
            </Card>
          )}

          {visible.length > 0 && desktop && (
            <div className="overflow-x-auto rounded-card border border-line bg-surface">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Your problems</caption>
                <thead className="sticky top-0 z-10 bg-ink-elevated text-xs text-muted">
                  <tr className="border-b border-line">
                    <SortHeader label="Problem" column="title" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <SortHeader label="Platform" column="platform" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <SortHeader label="Topic" column="topic" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <SortHeader label="Difficulty" column="difficulty" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <SortHeader label="Next review" column="dueOn" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <SortHeader label="Reps" column="reps" activeKey={sort.key} dir={sort.dir} onToggle={toggleSort} />
                    <th scope="col" className="w-14 px-2 py-3">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {visible.map((problem) => (
                      <motion.tr key={problem.id} {...rowMotion} className="border-b border-line transition-colors duration-150 last:border-b-0 hover:bg-surface-2/75">
                        <td className="px-4 py-3">
                          <ProblemTitle problem={problem} pattern={pattern} />
                          <NotesMatch problem={problem} pattern={pattern} />
                        </td>
                        <td className="px-4 py-3">
                          <PlatformBadge platform={problem.platform} />
                        </td>
                        <td className="px-4 py-3 text-muted">{problem.topic}</td>
                        <td className="px-4 py-3">
                          <DifficultyBadge difficulty={problem.difficulty} />
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <DueText problem={problem} today={today} />
                        </td>
                        <td className="tabular px-4 py-3 text-muted">{problem.reps}</td>
                        <td className="px-2 py-1.5">{menuFor(problem)}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}

          {visible.length > 0 && !desktop && (
            <ul aria-label="Your problems" className="flex flex-col rounded-card border border-line bg-surface">
              <AnimatePresence initial={false}>
                {visible.map((problem) => (
                  <motion.li key={problem.id} {...rowMotion} className="flex items-start gap-2 border-b border-line p-4 pr-2 last:border-b-0">
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <ProblemTitle problem={problem} pattern={pattern} />
                      <NotesMatch problem={problem} pattern={pattern} />
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform={problem.platform} />
                        <DifficultyBadge difficulty={problem.difficulty} />
                        <span className="text-xs text-muted">{problem.topic}</span>
                        <span className="tabular text-xs text-muted">· {problem.reps} reps</span>
                      </div>
                      <p className="text-sm text-muted">
                        Next review: <DueText problem={problem} today={today} />
                      </p>
                    </div>
                    {menuFor(problem)}
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>
      )}

      {adding && (
        <ProblemDialog
          mode="add"
          topics={topics}
          onClose={() => setAdding(false)}
          onSubmit={async (input, confidence) => {
            const wasEmpty = problems?.length === 0
            const created = await add(input, confidence)
            if (wasEmpty) focusHeading.current = true
            const dueText = formatDue(created.dueOn, today).toLowerCase()
            announce(`Added ${created.title}. First review ${dueText}.`)
            showToast(dueText === 'tomorrow' ? 'Problem added. First review tomorrow.' : `Problem added. First review ${dueText}.`)
          }}
        />
      )}
      {editing && (
        <ProblemDialog
          key={editing.id}
          mode="edit"
          problem={editing}
          topics={topics}
          onClose={() => setEditing(null)}
          onSubmit={async (input) => {
            const updated = await update(editing.id, input)
            const msg = `Saved changes to ${updated.title}.`
            announce(msg)
            showToast(msg)
          }}
        />
      )}
      {historyOf && (
        <ReviewHistoryDialog
          key={historyOf.id}
          problem={historyOf}
          onClose={() => setHistoryId(null)}
          onEdit={async (reviewId, rating, confidence) => reportHistoryChange('Rating changed.', await editReview(historyOf.id, reviewId, rating, confidence))}
          onDelete={async (reviewId, confidence) => reportHistoryChange('Review deleted.', await deleteReview(historyOf.id, reviewId, confidence))}
        />
      )}
      <Dialog
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        title={deleting ? `Delete ${deleting.title}?` : 'Delete problem?'}
        description="Its review history is deleted too. This can’t be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleting(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={confirmDelete} disabled={deletePending}>
              Delete problem
            </Button>
          </>
        }
      >
        {deleteError && (
          <p role="alert" className="text-sm text-error">
            {deleteError}
          </p>
        )}
      </Dialog>
    </>
  )
}
