import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import { Badge, Button, buttonClasses, Card, EmptyState, MiniCurve, ProgressBar, SkeletonBlock } from '../components/ui'
import { repository, type ReviewLog } from '../data'
import { subscribeProblemCacheClear, subscribeProblemsChanged } from '../data/problemCache'
import { useAuth } from '../hooks/useAuth'
import { useProblems } from '../hooks/useProblems'
import { useToday } from '../hooks/useToday'
import { addDays, type IsoDate } from '../lib/dates'
import { errorMessage } from '../lib/errors'
import { formatDate } from '../lib/format'
import { currentStreak, dueThisWeek, reviewDay, reviewsThisWeek, topicStats, weakestTopics } from '../lib/stats'

/** Reviews from the last year: the streak can run long; the other numbers use 7, 14, or 30 days. */
function useRecentReviews(today: IsoDate) {
  const [state, setState] = useState<{ reviews: ReviewLog[] | null; error: string | null }>({ reviews: null, error: null })
  const since = addDays(today, -365)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true
    const load = () => {
      repository
        .listReviews(since)
        .then((reviews) => {
          if (active) setState({ reviews, error: null })
        })
        .catch((cause: unknown) => {
          if (active) setState({ reviews: null, error: errorMessage(cause) })
        })
    }
    load()
    const unsubClear = subscribeProblemCacheClear(() => setState({ reviews: null, error: null }))
    const unsubChange = subscribeProblemsChanged(load)
    return () => {
      active = false
      unsubClear()
      unsubChange()
    }
  }, [since, attempt])

  return { reviews: state.reviews, error: state.error, retry: () => setAttempt((n) => n + 1) }
}

function Stat({ label, value, unit, hint, accent }: { label: string; value: number; unit: string; hint: string; accent?: boolean }) {
  return (
    <section className="flex flex-col gap-1 p-5 sm:p-6">
      <h2 className="text-xs text-muted sm:text-sm">{label}</h2>
      <p className="flex flex-wrap items-baseline gap-x-1.5">
        <span className={accent ? 'tabular font-title text-3xl text-highlight sm:text-[2.25rem]' : 'tabular font-title text-3xl sm:text-[2.25rem]'}>
          {value}
        </span>
        <span className="text-xs text-muted sm:text-sm">{unit}</span>
      </p>
      <p className="text-xs text-muted">{hint}</p>
    </section>
  )
}

function DailyBarChart({ reviews, today }: { reviews: ReviewLog[]; today: IsoDate }) {
  const [hovered, setHovered] = useState<number | null>(null)
  const days = useMemo(() => {
    const counts = new Map<IsoDate, number>()
    for (const review of reviews) {
      const day = reviewDay(review)
      counts.set(day, (counts.get(day) ?? 0) + 1)
    }
    return Array.from({ length: 14 }, (_, idx) => {
      const date = addDays(today, idx - 13)
      return { date, count: counts.get(date) ?? 0, isToday: idx === 13 }
    })
  }, [reviews, today])

  const max = Math.max(4, ...days.map((d) => d.count))
  const total14 = days.reduce((sum, d) => sum + d.count, 0)
  const w = 560
  const h = 156
  const pad = { top: 20, right: 8, bottom: 26, left: 28 }
  const plotW = w - pad.left - pad.right
  const plotH = h - pad.top - pad.bottom
  const step = plotW / 14
  const barW = Math.max(14, step - 8)
  const activeDay = hovered === null ? null : days[hovered]

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h2 className="font-title text-xl">Reviews per day</h2>
          <p className="text-sm text-muted">Last 14 days of completed ratings.</p>
        </div>
        <span className="tabular text-sm text-muted">
          {activeDay ? `${formatDate(activeDay.date)} · ${activeDay.count} ${activeDay.count === 1 ? 'review' : 'reviews'}` : `${total14} total`}
        </span>
      </div>
      <svg
        role="img"
        aria-label={`Reviews per day over the last 14 days: ${total14} reviews total`}
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full"
        onMouseLeave={() => setHovered(null)}
      >
        {[0, Math.ceil(max / 2), max].map((tick) => {
          const y = pad.top + plotH - (tick / max) * plotH
          return (
            <g key={tick}>
              <line x1={pad.left} x2={w - pad.right} y1={y} y2={y} stroke="var(--line)" strokeDasharray={tick === 0 ? undefined : '2 5'} />
              <text x={pad.left - 6} y={y + 4} fill="var(--muted)" fontSize={10} textAnchor="end" className="tabular">
                {tick}
              </text>
            </g>
          )
        })}
        {days.map((day, idx) => {
          const x = pad.left + idx * step + (step - barW) / 2
          const barH = day.count > 0 ? Math.max(4, (day.count / max) * plotH) : 2
          const y = pad.top + plotH - barH
          const isHover = hovered === idx
          return (
            <g
              key={day.date}
              role="button"
              tabIndex={0}
              aria-label={`${formatDate(day.date)}: ${day.count} ${day.count === 1 ? 'review' : 'reviews'}`}
              aria-pressed={isHover}
              onMouseEnter={() => setHovered(idx)}
              onFocus={() => setHovered(idx)}
              onClick={() => setHovered((cur) => (cur === idx ? null : idx))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setHovered((cur) => (cur === idx ? null : idx))
                }
              }}
              className="cursor-pointer outline-none"
            >
              <rect x={pad.left + idx * step} y={pad.top} width={step} height={plotH} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={barW}
                height={barH}
                rx={3}
                fill={day.count > 0 ? 'var(--highlight)' : 'var(--surface-2)'}
                fillOpacity={day.count > 0 ? (isHover || day.isToday ? 1 : 0.76) : 1}
              />
              {day.count > 0 && (
                <text x={x + barW / 2} y={y - 5} fill={isHover ? 'var(--highlight)' : 'var(--text)'} fontSize={10} textAnchor="middle" className="tabular">
                  {day.count}
                </text>
              )}
              {(idx === 0 || idx === 6 || idx === 13) && (
                <text x={x + barW / 2} y={h - 6} fill="var(--muted)" fontSize={10} textAnchor="middle" className="tabular">
                  {idx === 13 ? 'Today' : idx === 6 ? '7d ago' : '14d ago'}
                </text>
              )}
            </g>
          )
        })}
      </svg>
    </Card>
  )
}

// Rounded down, so a topic just short of perfect never reads as 100%.
const percent = (share: number) => `${Math.floor(share * 100)}%`

export default function Dashboard() {
  const { mode } = useAuth()
  const today = useToday()
  const { problems, loadError, reload } = useProblems()
  const { reviews, error: reviewsError, retry } = useRecentReviews(today)
  const error = loadError ?? reviewsError

  if (error) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <Card className="flex max-w-prose flex-col items-start gap-3">
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
          <Button
            variant="secondary"
            onClick={() => {
              void reload()
              retry()
            }}
          >
            Try again
          </Button>
        </Card>
      </>
    )
  }

  if (!problems || !reviews) {
    return (
      <>
        <PageHeader title="Dashboard" />
        <SkeletonBlock rows={3} />
      </>
    )
  }

  const streak = currentStreak(reviews, today)
  const reviewedToday = reviews.some((review) => reviewDay(review) === today)
  const anythingDue = problems.some((problem) => problem.dueOn <= today)
  const streakHint = reviewedToday ? 'Reviewed today' : streak === 0 ? 'Review today to start one' : anythingDue ? 'Review today to keep it' : 'Nothing due today'
  const topics = topicStats(problems, reviews, today)
  const weakest = weakestTopics(topics)

  if (problems.length === 0) {
    return (
      <>
        <PageHeader title="Dashboard" badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}>
          <span>Streak, recent cadence, and topic recall across your problems.</span>
        </PageHeader>
        <EmptyState
          message="Your streak and topic strength show up here once you’ve logged a problem."
          action={
            <Link to="/problems" className={buttonClasses('primary')}>
              Add problem
            </Link>
          }
        />
      </>
    )
  }

  return (
    <>
      <PageHeader title="Dashboard" badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}>
        <span>Streak, recent cadence, and topic recall across your problems.</span>
      </PageHeader>

      <div className="flex flex-col gap-6">
        {/* Unified hairline-divided KPI ledger strip */}
        <div className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-card border border-line bg-surface lg:grid-cols-4 lg:divide-y-0">
          <Stat label="Current streak" value={streak} unit={streak === 1 ? 'day' : 'days'} hint={streakHint} accent={streak > 0} />
          <Stat label="Reviews this week" value={reviewsThisWeek(reviews, today)} unit="done" hint="Last 7 days" />
          <Stat label="Due this week" value={dueThisWeek(problems, today)} unit="problems" hint="Next 7 days, overdue included" />
          <Stat label="Problems total" value={problems.length} unit="logged" hint={`${topics.length} topics`} />
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <DailyBarChart reviews={reviews} today={today} />

          <Card className="flex flex-col justify-between gap-4 bg-ink-elevated">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-xl">Memory curve</h2>
              <p className="text-sm text-muted">
                {streak > 0 && reviewedToday && `You’ve reviewed ${streak === 1 ? 'today' : `${streak} days in a row`}. Each review lifts the curve.`}
                {streak > 0 && !reviewedToday && anythingDue && `Your ${streak}-day streak is alive. Rate one problem on Today to keep it going.`}
                {streak > 0 && !reviewedToday && !anythingDue && `Nothing is due today, so the schedule is resting between intervals.`}
                {streak === 0 && anythingDue && 'Rate a problem on Today to start a streak. Each review slows the next drop.'}
                {streak === 0 && !anythingDue && 'Nothing is due today. Your streak starts again with your next review.'}
              </p>
            </div>
            <MiniCurve className="max-w-none" />
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
          <Card className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-xl">Topics</h2>
              <p className="text-sm text-muted">Problems per topic, and share rated Good or Easy in the last 30 days.</p>
            </div>
            <ul className="divide-y divide-line">
              {topics.map((stat) => (
                <li key={stat.topic} className="flex flex-col gap-2 py-3.5 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
                    <Link
                      to={`/problems?topic=${encodeURIComponent(stat.topic)}`}
                      className="rounded-input font-medium underline-offset-4 hover:text-highlight hover:underline [overflow-wrap:anywhere]"
                    >
                      {stat.topic}
                    </Link>
                    <span className="tabular text-muted">
                      {stat.problems === 1 ? '1 problem' : `${stat.problems} problems`}
                      {' · '}
                      {stat.strength === null ? 'no reviews yet' : `${percent(stat.strength)} Good or Easy`}
                    </span>
                  </div>
                  <ProgressBar
                    value={stat.strength === null ? 0 : Math.floor(stat.strength * 100)}
                    max={100}
                    label={`${stat.topic} strength`}
                    valueText={stat.strength === null ? 'No reviews in the last 30 days' : `${percent(stat.strength)} Good or Easy`}
                  />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-4 self-start">
            <div className="flex flex-col gap-1">
              <h2 className="font-title text-xl">Weakest topics</h2>
              <p className="text-sm text-muted">Lowest share of Good or Easy ratings in the last 30 days.</p>
            </div>
            {weakest.length === 0 ? (
              <p className="text-sm text-muted">No weak topics right now. Keep rating problems on Today and this list will point out where to focus.</p>
            ) : (
              <ol className="divide-y divide-line">
                {weakest.map((stat, index) => (
                  <li key={stat.topic} className="flex items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1">
                    <div className="flex min-w-0 items-baseline gap-3">
                      <span className="tabular w-4 shrink-0 text-sm text-muted">{index + 1}</span>
                      <div className="flex min-w-0 flex-col">
                        <span className="font-medium [overflow-wrap:anywhere]">{stat.topic}</span>
                        <span className="tabular text-xs text-muted">
                          {`${percent(stat.strength)} Good or Easy across ${stat.reviews === 1 ? '1 rating' : `${stat.reviews} ratings`}`}
                        </span>
                      </div>
                    </div>
                    <Link
                      to={`/problems?topic=${encodeURIComponent(stat.topic)}`}
                      className={buttonClasses('secondary', 'sm')}
                    >
                      View
                    </Link>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </>
  )
}
