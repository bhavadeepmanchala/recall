import { useMemo } from 'react'
import { cn } from '../../lib/cn'
import { buildCurve } from '../../lib/curve'

const FRAME = { width: 480, height: 220, padding: { top: 28, right: 24, bottom: 32, left: 42 } }

/** Static forgetting curve for auth split panels (zero GSAP or landing dependencies). */
export function BrandCurve({ className }: { className?: string }) {
  const curve = useMemo(() => buildCurve(FRAME), [])
  const plotRight = FRAME.width - FRAME.padding.right
  const dayList = curve.reviews.map((r) => r.day).join(', ')

  return (
    <svg
      aria-label={`Static forgetting curve showing memory lifting on days ${dayList}`}
      role="img"
      viewBox={`0 0 ${FRAME.width} ${FRAME.height}`}
      className={cn('h-auto w-full', className)}
    >
      {[
        { y: curve.topY, label: '100%', dash: '2 6' },
        { y: curve.midY, label: '50%', dash: '2 6' },
        { y: curve.bottomY, label: '0%', dash: undefined },
      ].map((guide) => (
        <g key={guide.label}>
          <line x1={FRAME.padding.left} x2={plotRight} y1={guide.y} y2={guide.y} stroke="var(--line)" strokeDasharray={guide.dash} />
          <text x={FRAME.padding.left - 8} y={guide.y + 4} fill="var(--muted)" fontSize={11} textAnchor="end" className="tabular">
            {guide.label}
          </text>
        </g>
      ))}
      <path d={curve.savedArea} fill="var(--muted)" fillOpacity={0.1} />
      <path d={curve.baselinePath} fill="none" stroke="var(--muted)" strokeOpacity={0.55} strokeWidth={1.5} strokeDasharray="4 4" />
      <path d={curve.path} fill="none" stroke="var(--highlight)" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
      {curve.reviews.map((review) => (
        <g key={review.day}>
          <circle cx={review.x} cy={review.y} r={8} fill="var(--highlight)" fillOpacity={0.18} />
          <circle cx={review.x} cy={review.y} r={4} fill="var(--highlight)" />
          <text x={review.x} y={curve.bottomY + 18} fill="var(--muted)" fontSize={11} textAnchor="middle" className="tabular">
            {`Day ${review.day}`}
          </text>
        </g>
      ))}
    </svg>
  )
}
