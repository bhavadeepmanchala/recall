import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { ProblemDialog } from '../components/problems/ProblemDialog'
import { ReviewCard } from '../components/problems/ReviewCard'
import { Badge, Button, Card, EmptyState, MiniCurve, SkeletonBlock } from '../components/ui'
import { repository, type ReviewLog } from '../data'
import { subscribeProblemCacheClear, subscribeProblemsChanged } from '../data/problemCache'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { useAuth } from '../hooks/useAuth'
import { useProblems } from '../hooks/useProblems'
import { useToast } from '../hooks/useToast'
import { useToday } from '../hooks/useToday'
import { addDays, daysBetween, type IsoDate } from '../lib/dates'
import { formatDue, formatInterval } from '../lib/format'
import { RATING_LABELS } from '../lib/scheduler'
import { currentStreak, reviewDay } from '../lib/stats'

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

function useTodayStats(today: IsoDate) {
  const [reviews, setReviews] = useState<ReviewLog[] | null>(null)

  useEffect(() => {
    let active = true
    const load = () => {
      repository
        .listReviews(addDays(today, -365))
        .then((list) => {
          if (active) setReviews(list)
        })
        .catch(() => {
          // Non-fatal: Today's queue works even if history summary fails.
        })
    }
    load()
    const unsubClear = subscribeProblemCacheClear(() => setReviews(null))
    const unsubChange = subscribeProblemsChanged(load)
    return () => {
      active = false
      unsubClear()
      unsubChange()
    }
  }, [today])

  return reviews
}

export default function Today() {
  const { mode } = useAuth()
  const { problems, loadError, reload, add, review } = useProblems()
  const today = useToday()
  const reviews = useTodayStats(today)
  const { showToast } = useToast()
  const [adding, setAdding] = useState(false)
  const [announcement, announce] = useAnnouncer()
  const focusTarget = useRef<string | null>(null)

  const due = problems?.filter((problem) => problem.dueOn <= today) ?? []
  const overdueCount = due.filter((problem) => problem.dueOn < today).length
  const upcoming = problems?.filter((problem) => problem.dueOn > today) ?? []
  const nextDueIn = upcoming[0] ? daysBetween(today, upcoming[0].dueOn) : null
  const reviewedToday = reviews ? reviews.filter((r) => reviewDay(r) === today).length : 0
  const sessionTotal = reviewedToday + due.length
  const streak = reviews ? currentStreak(reviews, today) : null
  const progressPct = sessionTotal > 0 ? Math.min(100, (reviewedToday / sessionTotal) * 100) : 0

  const dueRef = useRef(due)
  const pendingIds = useRef(new Set<string>())
  useEffect(() => {
    dueRef.current = due
  })

  useEffect(() => {
    if (!focusTarget.current) return
    document.getElementById(focusTarget.current)?.focus()
    focusTarget.current = null
  })

  const nextDueText = nextDueIn === null ? 'None scheduled' : nextDueIn === 1 ? 'Tomorrow' : `In ${nextDueIn} days`

  return (
    <>
      <PageHeader
        title="Today"
        badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}
        actions={
          problems && problems.length > 0 ? (
            <Button onClick={() => setAdding(true)}>Add problem</Button>
          ) : undefined
        }
      >
        <span>{dateFormat.format(new Date())}</span>
        {problems && <span className="tabular"> · {due.length === 1 ? '1 due today' : `${due.length} due today`}</span>}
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

      {!problems && !loadError && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <SkeletonBlock rows={3} />
          <SkeletonBlock rows={1} />
        </div>
      )}

      {problems && problems.length === 0 && (
        <EmptyState
          message="Add a problem you solved and Recall will bring it back at the right time."
          action={<Button onClick={() => setAdding(true)}>Add problem</Button>}
        />
      )}

      {problems && problems.length > 0 && (
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            {due.length > 0 ? (
              <ul className="flex flex-col">
                <AnimatePresence initial={false}>
                  {due.map((problem, index) => (
                    <motion.li
                      key={problem.id}
                      layout
                      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
                      transition={{ duration: 0.2, ease: 'easeOut' }}
                      className="mb-4 overflow-hidden"
                    >
                      <ReviewCard
                        problem={problem}
                        today={today}
                        active={index === 0}
                        onRate={async (rating) => {
                          pendingIds.current.add(problem.id)
                          let updated
                          try {
                            updated = await review(problem.id, rating)
                          } finally {
                            pendingIds.current.delete(problem.id)
                          }
                          const list = dueRef.current
                          const idx = list.findIndex((p) => p.id === problem.id)
                          const remaining = list.filter((p) => p.id !== problem.id && !pendingIds.current.has(p.id))
                          const neighbour = remaining[Math.min(Math.max(idx, 0), remaining.length - 1)]
                          focusTarget.current = neighbour ? `review-card-${neighbour.id}` : 'today-empty'
                          const message = `${problem.title} rated ${RATING_LABELS[rating]}. Next review in ${formatInterval(updated.intervalDays)}.`
                          announce(message)
                          showToast(message)
                        }}
                      />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              <Card id="today-empty" tabIndex={-1} className="flex flex-col items-start gap-5 border-highlight/35 outline-none">
                <MiniCurve />
                {nextDueIn !== null && (
                  <div className="flex flex-col gap-1.5">
                    <h2 className="font-title text-xl">
                      {nextDueIn === 1 ? 'All caught up. Next review tomorrow.' : `All caught up. Next review in ${nextDueIn} days.`}
                    </h2>
                    <p className="max-w-prose text-sm text-muted">
                      Recall holds problems back until the curve drops, so your effort goes where memory is actually fading.
                    </p>
                  </div>
                )}
              </Card>
            )}
          </div>

          <aside aria-label="Session summary" className="flex flex-col overflow-hidden rounded-card border border-line bg-ink-elevated lg:sticky lg:top-8">
            <div className="flex flex-col gap-2.5 border-b border-line p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-title text-lg">Session</h2>
                <span className="tabular text-sm text-muted">{`${reviewedToday} of ${sessionTotal} reviewed`}</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={Math.max(1, sessionTotal)}
                aria-valuenow={reviewedToday}
                aria-valuetext={`${reviewedToday} of ${sessionTotal} reviewed`}
                aria-label="Today review progress"
                className="h-1.5 w-full overflow-hidden rounded-pill bg-surface-2"
              >
                <motion.div
                  className="h-full rounded-pill bg-highlight"
                  initial={false}
                  animate={{ width: `${progressPct}%` }}
                  transition={{ duration: 0.22, ease: 'easeOut' }}
                />
              </div>
            </div>

            <dl className="grid grid-cols-2 divide-x divide-y divide-line text-sm">
              <div className="flex flex-col gap-0.5 p-4">
                <dt className="text-xs text-muted">Reviewed today</dt>
                <dd className="tabular font-title text-2xl">{reviewedToday}</dd>
              </div>
              <div className="flex flex-col gap-0.5 p-4">
                <dt className="text-xs text-muted">Remaining</dt>
                <dd className="tabular font-title text-2xl">
                  {due.length}
                  {overdueCount > 0 && <span className="ml-1.5 text-xs font-normal text-medium">{`(${overdueCount} overdue)`}</span>}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 p-4">
                <dt className="text-xs text-muted">Streak</dt>
                <dd className="tabular font-title text-xl">{streak === null ? '—' : streak === 1 ? '1 day' : `${streak} days`}</dd>
              </div>
              <div className="flex flex-col gap-0.5 p-4">
                <dt className="text-xs text-muted">Next due</dt>
                <dd className="tabular text-sm font-medium text-text">{nextDueText}</dd>
              </div>
            </dl>

            <div className="flex flex-col gap-2.5 border-t border-line bg-surface/50 p-5">
              <MiniCurve className="max-w-none" />
              <p className="text-xs text-muted">Each rating lifts recall back to 100% and lengthens the next interval.</p>
            </div>
          </aside>
        </div>
      )}

      {adding && (
        <ProblemDialog
          mode="add"
          onClose={() => setAdding(false)}
          onSubmit={async (input, confidence) => {
            const created = await add(input, confidence)
            if (problems?.length === 0) focusTarget.current = 'today-empty'
            const dueText = formatDue(created.dueOn, today).toLowerCase()
            const msg = dueText === 'tomorrow' ? 'Problem added. First review tomorrow.' : `Problem added. First review ${dueText}.`
            announce(`Added ${created.title}. First review ${dueText}.`)
            showToast(msg)
          }}
        />
      )}
    </>
  )
}
