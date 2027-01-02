import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useMemo, useRef, useState } from 'react'
import { PageHeader } from '../components/layout/PageHeader'
import { ProblemDialog } from '../components/problems/ProblemDialog'
import { ReviewCard } from '../components/problems/ReviewCard'
import { Badge, Button, Card, EmptyState, MiniCurve, SkeletonBlock } from '../components/ui'
import { repository, type ReviewLog } from '../data'
import { subscribeProblemCacheClear, subscribeProblemsChanged, subscribeReviewCommitted } from '../data/problemCache'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { useAuth } from '../hooks/useAuth'
import { useDailyReviewLimit } from '../hooks/useDailyReviewLimit'
import { useProblems } from '../hooks/useProblems'
import { useToast } from '../hooks/useToast'
import { useToday } from '../hooks/useToday'
import { buildDailyQueue, countReviewsOnDay } from '../lib/dailyQueue'
import { addDays, type IsoDate } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatDue, formatInterval } from '../lib/format'
import { RATING_LABELS } from '../lib/scheduler'
import { currentStreak } from '../lib/stats'

const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long' })

interface TodayReviewsState {
  reviews: ReviewLog[] | null
  error: string | null
  pendingCommitted: number
  loadedForCommit: number
  committedDay: IsoDate
}

function useTodayReviews(today: IsoDate) {
  const [state, setState] = useState<TodayReviewsState>({
    reviews: null,
    error: null,
    pendingCommitted: 0,
    loadedForCommit: 0,
    committedDay: today,
  })
  const [attempt, setAttempt] = useState(0)
  const commitSeqRef = useRef(0)
  const dayRef = useRef<IsoDate>(today)

  useEffect(() => {
    let active = true
    if (dayRef.current !== today) {
      dayRef.current = today
      commitSeqRef.current = 0
    }
    const since = addDays(today, -365)
    const load = () => {
      const requestSeq = commitSeqRef.current
      repository
        .listReviews(since)
        .then((list) => {
          if (!active) return
          setState((prev) => {
            if (prev.committedDay === today && requestSeq < prev.loadedForCommit) return prev
            return {
              reviews: list,
              error: null,
              pendingCommitted: Math.max(0, commitSeqRef.current - requestSeq),
              loadedForCommit: requestSeq,
              committedDay: today,
            }
          })
        })
        .catch((cause: unknown) => {
          if (!active) return
          // Keep existing reviews and pending commits on refresh failure so capacity never jumps backward.
          setState((prev) => (prev.reviews !== null ? prev : { ...prev, error: errorMessage(cause) }))
        })
    }
    load()
    const unsubCommit = subscribeReviewCommitted(() => {
      commitSeqRef.current += 1
      setState((prev) => ({
        ...prev,
        pendingCommitted: (prev.committedDay === today ? prev.pendingCommitted : 0) + 1,
        committedDay: today,
      }))
    })
    const unsubClear = subscribeProblemCacheClear(() => {
      commitSeqRef.current = 0
      setState({
        reviews: null,
        error: null,
        pendingCommitted: 0,
        loadedForCommit: 0,
        committedDay: today,
      })
    })
    const unsubChange = subscribeProblemsChanged(load)
    return () => {
      active = false
      unsubCommit()
      unsubClear()
      unsubChange()
    }
  }, [today, attempt])

  const retry = () => {
    setState((prev) => ({ ...prev, error: null }))
    setAttempt((n) => n + 1)
  }

  return {
    reviews: state.reviews,
    error: state.error,
    pendingCommitted: state.committedDay === today ? state.pendingCommitted : 0,
    loading: state.reviews === null && state.error === null,
    retry,
  }
}

export default function Today() {
  const { mode } = useAuth()
  const { problems, loadError, reload, add, review } = useProblems()
  const today = useToday()
  const [dailyLimit] = useDailyReviewLimit()
  const { reviews, error: reviewsError, pendingCommitted, loading: reviewsLoading, retry: retryReviews } = useTodayReviews(today)
  const { showToast } = useToast()
  const [adding, setAdding] = useState(false)
  const [announcement, announce] = useAnnouncer()
  const focusTarget = useRef<string | null>(null)

  const topics = useMemo(() => [...new Set((problems ?? []).map((p) => p.topic))].sort(), [problems])
  const effectiveReviewedToday = useMemo(
    () => (reviews ? countReviewsOnDay(reviews, today) + pendingCommitted : 0),
    [reviews, today, pendingCommitted],
  )
  const queueResult = useMemo(
    () => (problems && reviews ? buildDailyQueue(problems, effectiveReviewedToday, today, dailyLimit) : null),
    [problems, reviews, effectiveReviewedToday, today, dailyLimit],
  )
  const due = useMemo(() => queueResult?.queue ?? [], [queueResult])
  const overdueCount = queueResult?.overdueCount ?? 0
  const waitingCount = queueResult?.waitingCount ?? 0
  const limitReached = queueResult?.limitReached ?? false
  const nextDueIn = queueResult?.nextDueIn ?? null
  const sessionTotal = effectiveReviewedToday + due.length
  const streak = reviews ? currentStreak(reviews, today) : null
  const progressPct = sessionTotal > 0 ? Math.min(100, (effectiveReviewedToday / sessionTotal) * 100) : 0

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
  const ready = problems !== null && problems.length > 0 && reviews !== null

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
        {queueResult && <span className="tabular"> · {due.length === 1 ? '1 due today' : `${due.length} due today`}</span>}
      </PageHeader>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {loadError && (
        <Card className="flex max-w-prose flex-col items-start gap-3">
          <p role="alert" className="text-sm text-error">
            {loadError}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              void reload()
              if (reviewsError) retryReviews()
            }}
          >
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

      {problems && !loadError && problems.length === 0 && (
        <EmptyState
          message="Add a problem you solved and Recall will bring it back at the right time."
          action={<Button onClick={() => setAdding(true)}>Add problem</Button>}
        />
      )}

      {problems && !loadError && problems.length > 0 && reviewsError && reviews === null && (
        <Card className="flex max-w-prose flex-col items-start gap-3">
          <p role="alert" className="text-sm text-error">
            {reviewsError}
          </p>
          <Button variant="secondary" onClick={retryReviews}>
            Try again
          </Button>
        </Card>
      )}

      {problems && !loadError && problems.length > 0 && reviewsLoading && (
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
          <SkeletonBlock rows={3} />
          <SkeletonBlock rows={1} />
        </div>
      )}

      {ready && !loadError && (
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
                {limitReached ? (
                  <div className="flex flex-col gap-1.5">
                    <h2 className="font-title text-xl">Daily limit reached</h2>
                    <p className="max-w-prose text-sm font-medium text-text">
                      {waitingCount === 1 ? '1 problem waiting for tomorrow.' : `${waitingCount} problems waiting for tomorrow.`}
                    </p>
                    <p className="max-w-prose text-sm text-muted">
                      Your due dates stay unchanged. Waiting problems carry over to tomorrow automatically.
                    </p>
                  </div>
                ) : (
                  nextDueIn !== null && (
                    <div className="flex flex-col gap-1.5">
                      <h2 className="font-title text-xl">
                        {nextDueIn === 1 ? 'All caught up. Next review tomorrow.' : `All caught up. Next review in ${nextDueIn} days.`}
                      </h2>
                      <p className="max-w-prose text-sm text-muted">
                        Recall holds problems back until the curve drops, so your effort goes where memory is actually fading.
                      </p>
                    </div>
                  )
                )}
              </Card>
            )}
          </div>

          <aside aria-label="Session summary" className="flex flex-col overflow-hidden rounded-card border border-line bg-ink-elevated lg:sticky lg:top-8">
            <div className="flex flex-col gap-2.5 border-b border-line p-5">
              <div className="flex items-baseline justify-between gap-2">
                <h2 className="font-title text-lg">Session</h2>
                <span className="tabular text-sm text-muted">{`${effectiveReviewedToday} of ${sessionTotal} reviewed`}</span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={Math.max(1, sessionTotal)}
                aria-valuenow={effectiveReviewedToday}
                aria-valuetext={`${effectiveReviewedToday} of ${sessionTotal} reviewed`}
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
                <dd className="tabular font-title text-2xl">{effectiveReviewedToday}</dd>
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
          topics={topics}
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
