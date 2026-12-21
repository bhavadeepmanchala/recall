import { motion } from 'framer-motion'
import { useState } from 'react'
import type { Problem, Rating } from '../../data'
import { cn } from '../../lib/cn'
import { daysBetween, type IsoDate } from '../../lib/dates'
import { errorMessage } from '../../lib/errors'
import { formatInterval } from '../../lib/format'
import { previewIntervals, RATING_LABELS, RATINGS } from '../../lib/scheduler'
import { Badge, DifficultyBadge, PlatformBadge } from '../ui'

/** One due problem on Today, with a full-width four-segment rating bar and next intervals. */
export function ReviewCard({
  problem,
  today,
  active = false,
  onRate,
}: {
  problem: Problem
  today: IsoDate
  active?: boolean
  onRate: (rating: Rating) => Promise<void>
}) {
  const [pending, setPending] = useState<Rating | null>(null)
  const [error, setError] = useState<string | null>(null)
  const intervals = previewIntervals(problem)
  const overdue = -daysBetween(today, problem.dueOn)
  const titleId = `review-${problem.id}`

  const rate = async (rating: Rating) => {
    setPending(rating)
    setError(null)
    try {
      await onRate(rating)
    } catch (cause) {
      setError(errorMessage(cause))
      setPending(null)
    }
  }

  const hoverTone: Record<Rating, string> = {
    1: 'hover:bg-hard/12 hover:text-hard',
    2: 'hover:bg-medium/12 hover:text-medium',
    3: 'hover:bg-highlight-soft hover:text-highlight',
    4: 'hover:bg-easy/12 hover:text-easy',
  }

  return (
    <article
      id={`review-card-${problem.id}`}
      tabIndex={-1}
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-4 rounded-card border bg-surface p-4 outline-none transition-colors duration-150 focus-visible:border-highlight sm:p-5',
        active ? 'border-highlight/45 shadow-menu' : 'border-line',
        overdue > 0 && 'border-l-2 border-l-medium',
      )}
    >
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h2 className="text-base font-medium sm:text-lg [overflow-wrap:anywhere]">
            {problem.url ? (
              <a href={problem.url} target="_blank" rel="noreferrer" className="rounded-input underline-offset-4 hover:text-highlight hover:underline">
                <span id={titleId}>{problem.title}</span>
                <span className="sr-only"> (opens the problem in a new tab)</span>
              </a>
            ) : (
              <span id={titleId}>{problem.title}</span>
            )}
          </h2>
          {overdue > 0 && <Badge tone="medium">{overdue === 1 ? '1 day overdue' : `${overdue} days overdue`}</Badge>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PlatformBadge platform={problem.platform} />
          <DifficultyBadge difficulty={problem.difficulty} />
          <span className="text-xs text-muted">{problem.topic}</span>
          <span className="tabular text-xs text-muted">· {problem.reps === 1 ? '1 rep' : `${problem.reps} reps`}</span>
          <span className="tabular text-xs text-muted">· ease {problem.ease.toFixed(2)}</span>
        </div>
        {problem.notes && (
          <p className="line-clamp-3 max-w-prose border-l-2 border-line pl-3 text-sm whitespace-pre-line text-muted [overflow-wrap:anywhere]">
            {problem.notes}
          </p>
        )}
      </div>

      <div
        role="group"
        aria-label={`Rate how well you remembered ${problem.title}`}
        className="grid w-full grid-cols-4 overflow-hidden rounded-input border border-line bg-surface-2"
      >
        {RATINGS.map((rating, index) => {
          const label = RATING_LABELS[rating]
          const interval = formatInterval(intervals[rating])
          const isPending = pending === rating
          return (
            <motion.button
              key={rating}
              type="button"
              whileTap={{ scale: 0.97 }}
              transition={{ duration: 0.12, ease: 'easeOut' }}
              disabled={pending !== null}
              aria-label={`${label}: ${interval}`}
              onClick={() => rate(rating)}
              className={cn(
                'flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-2 transition-colors duration-150 ease-out',
                index > 0 && 'border-l border-line',
                'disabled:cursor-default',
                isPending
                  ? 'bg-highlight text-highlight-ink'
                  : cn(hoverTone[rating], 'disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-text'),
              )}
            >
              <span className="text-sm font-medium">{label}</span>
              <span className={cn('tabular text-xs', isPending ? 'text-highlight-ink' : 'text-muted')}>{interval}</span>
            </motion.button>
          )
        })}
      </div>
      {error && (
        <p role="alert" className="text-sm text-error">
          {error}
        </p>
      )}
    </article>
  )
}
