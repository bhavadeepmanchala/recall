import { cn } from '../../lib/cn'

/**
 * A thin progress bar. `label` names it ("Blind 75") and `valueText` says
 * where it stands ("4 of 15 added"). The fill is neutral: highlight yellow is
 * kept for primary actions, active navigation and the curve.
 */
export function ProgressBar({ value, max, label, valueText, className }: { value: number; max: number; label: string; valueText: string; className?: string }) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={valueText}
      aria-label={label}
      className={cn('h-2 w-full overflow-hidden rounded-pill bg-surface-2', className)}
    >
      <div className="h-full rounded-pill bg-text/80" style={{ width: `${percent}%` }} />
    </div>
  )
}
