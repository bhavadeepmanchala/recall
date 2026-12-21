import { cn } from '../../lib/cn'

/** The Recall mark: a small forgetting curve with one review. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 20" className={cn('h-4 w-7 text-highlight', className)}>
      <path d="M2 4c4 0 5 12 9 12 2 0 3-8 5-8 3 0 4 7 8 7h6" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}
