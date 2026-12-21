import { useMemo } from 'react'
import { buildCurve } from '../../lib/curve'
import { cn } from '../../lib/cn'

const FRAME = { width: 240, height: 96, padding: { top: 10, right: 8, bottom: 10, left: 8 } }

/** A small, static forgetting curve for empty states and the dashboard. Decorative. */
export function MiniCurve({ className }: { className?: string }) {
  const curve = useMemo(() => buildCurve(FRAME), [])
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${FRAME.width} ${FRAME.height}`} className={cn('h-auto w-full max-w-60', className)}>
      <line x1={FRAME.padding.left} x2={FRAME.width - FRAME.padding.right} y1={curve.bottomY} y2={curve.bottomY} stroke="var(--line)" />
      <path d={curve.path} fill="none" stroke="var(--highlight)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {curve.reviews.map((review) => (
        <circle key={review.day} cx={review.x} cy={review.y} r="3" fill="var(--highlight)" />
      ))}
    </svg>
  )
}
