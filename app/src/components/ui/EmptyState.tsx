import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { buttonClasses } from './buttonClasses'
import { MiniCurve } from './MiniCurve'

export interface EmptyStateProps {
  message: string
  action: ReactNode
}

/**
 * Full-width empty state panel used across Today, Problems, and Dashboard.
 * Combines the forgetting curve, one action-inviting line, and Browse sheets.
 */
export function EmptyState({ message, action }: EmptyStateProps) {
  return (
    <section className="flex w-full flex-col gap-6 rounded-card border border-line bg-surface p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
        <MiniCurve className="w-44 shrink-0 sm:w-52" />
        <p className="max-w-prose text-lg text-text">{message}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3">
        {action}
        <Link to="/sheets" className={buttonClasses('secondary')}>
          Browse sheets
        </Link>
      </div>
    </section>
  )
}
