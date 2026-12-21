import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { useInView } from '../../hooks/useInView'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { buildCurve, reviewTip, TOTAL_DAYS, type CurveFrame } from '../../lib/curve'

const WIDE_FROM = 440

function frameFor(width: number): CurveFrame {
  const w = Math.max(280, Math.round(width / 32) * 32)
  const wide = w >= WIDE_FROM
  return {
    width: w,
    height: Math.round(Math.min(360, Math.max(220, w * 0.56))),
    padding: wide ? { top: 36, right: 118, bottom: 42, left: 46 } : { top: 26, right: 20, bottom: 38, left: 44 },
  }
}

function useWidth(ref: RefObject<HTMLElement | null>, fallback: number): number {
  const [width, setWidth] = useState(fallback)
  useLayoutEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      if (element.clientWidth > 0) setWidth(element.clientWidth)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
  return width
}

/**
 * Hero forgetting curve: large, unboxed SVG beside the headline with zero
 * overlapping labels and no dashboard card chrome. Draws once cleanly on load
 * (or shows final state immediately under reduced motion).
 */
export function HeroCurve() {
  const reducedMotion = usePrefersReducedMotion()
  const rootRef = useRef<HTMLDivElement>(null)
  const measured = useWidth(rootRef, 600)
  const frame = useMemo(() => frameFor(measured), [measured])
  const curve = useMemo(() => buildCurve(frame), [frame])
  const wide = frame.width >= WIDE_FROM
  const font = 13
  const pathRef = useRef<SVGPathElement>(null)
  const baselineRef = useRef<SVGPathElement>(null)
  const dotsRef = useRef<(SVGGElement | null)[]>([])
  const labelsRef = useRef<SVGGElement>(null)
  const inView = useInView(rootRef)
  const inViewRef = useRef(inView)
  useEffect(() => {
    inViewRef.current = inView
  }, [inView])
  const [failed, setFailed] = useState(false)
  const [tip, setTip] = useState<number | null>(null)
  const timelineRef = useRef<{ play(from?: string | number): void; pause(at?: string | number): void; kill(): void } | null>(null)
  const titleId = useId()
  const descId = useId()

  const animate = !reducedMotion && !failed

  useEffect(() => {
    if (!animate) return
    let cancelled = false
    let revert: (() => void) | undefined
    import('gsap')
      .then(({ gsap }) => {
        const path = pathRef.current
        const baseline = baselineRef.current
        const labels = labelsRef.current
        if (cancelled || !path || !baseline || !labels) return
        const dots = dotsRef.current.filter((dot): dot is SVGGElement => dot !== null)
        const total = curve.totalLength
        let created: gsap.core.Timeline | undefined
        const context = gsap.context(() => {
          const tl = gsap.timeline({ paused: true })
          tl.set(path, { strokeDashoffset: total, opacity: 1 })
            .set(baseline, { strokeDashoffset: curve.baselineLength, opacity: 1 })
            .set(dots, { opacity: 0, y: -12 })
            .set(labels, { opacity: 0 })
            .to(baseline, { strokeDashoffset: 0, duration: 0.5, ease: 'power1.out' }, 0)

          let previousDay = 0
          curve.reviews.forEach((review, index) => {
            const span = review.day - previousDay
            previousDay = review.day
            tl.to(path, { strokeDashoffset: total - review.lengthBefore, duration: 0.18 + span * 0.025, ease: 'none' })
            tl.to(dots[index] ?? [], { opacity: 1, y: 0, duration: 0.16, ease: 'back.out(2)' }, '-=0.06')
            tl.to(path, { strokeDashoffset: total - review.lengthAfter, duration: 0.12, ease: 'power3.out' }, '-=0.02')
          })
          tl.to(path, { strokeDashoffset: 0, duration: 0.45, ease: 'none' }).to(labels, { opacity: 1, duration: 0.25, ease: 'power1.out' })
          created = tl
        })
        revert = () => context.revert()
        if (created) {
          timelineRef.current = created
          if (inViewRef.current && !document.hidden) created.play()
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      timelineRef.current?.kill()
      timelineRef.current = null
      revert?.()
    }
  }, [animate, curve])

  useEffect(() => {
    const tl = timelineRef.current
    if (!tl) return
    if (inView && !document.hidden) tl.play()
    else tl.pause()
  }, [inView])

  const tipOpen = tip !== null
  useEffect(() => {
    if (!tipOpen) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setTip(null)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [tipOpen])

  const hidden = animate
  const { padding, width, height } = frame
  const plotRight = width - padding.right
  const active = tip === null ? undefined : curve.reviews[tip]
  const lastDotX = curve.reviews.at(-1)?.x ?? curve.end.x
  const withReviewX = Math.max(curve.end.x + 14, lastDotX + 18)

  return (
    <div ref={rootRef} className="relative">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-labelledby={`${titleId} ${descId}`}
        width={width}
        height={height}
        className="block h-auto w-full overflow-visible"
      >
        <title id={titleId}>The forgetting curve</title>
        <desc id={descId}>
          {`Percent of a solution remembered over ${TOTAL_DAYS} days. Without review it falls close to 0 percent within days. With a review on days ${curve.reviews.map((r) => r.day).join(', ')} it jumps back to 100 percent each time, and each gap between reviews gets longer.`}
        </desc>

        {[
          { y: curve.topY, label: '100%', dash: '2 6' },
          { y: curve.midY, label: '50%', dash: '2 6' },
          { y: curve.bottomY, label: '0%', dash: undefined },
        ].map((guide) => (
          <g key={guide.label}>
            <line x1={padding.left} x2={plotRight} y1={guide.y} y2={guide.y} stroke="var(--line)" strokeDasharray={guide.dash} />
            <text x={padding.left - 8} y={guide.y + 4} fill="var(--muted)" fontSize={font} textAnchor="end" className="tabular">
              {guide.label}
            </text>
          </g>
        ))}

        {curve.reviews.map((review, index) => (
          <text key={review.day} x={review.x} y={curve.bottomY + 22} fill="var(--muted)" fontSize={font} textAnchor="middle" className="tabular">
            {wide || index === 0 ? `Day ${review.day}` : `D${review.day}`}
          </text>
        ))}

        <path
          ref={baselineRef}
          d={curve.baselinePath}
          fill="none"
          stroke="var(--muted)"
          strokeOpacity={0.55}
          strokeWidth={1.5}
          strokeDasharray={curve.baselineLength}
          strokeDashoffset={hidden ? curve.baselineLength : 0}
        />
        <path
          ref={pathRef}
          d={curve.path}
          fill="none"
          stroke="var(--highlight)"
          strokeWidth={wide ? 3 : 2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray={curve.totalLength}
          strokeDashoffset={hidden ? curve.totalLength : 0}
        />

        {curve.reviews.map((review, index) => (
          <g
            key={review.day}
            ref={(element) => {
              dotsRef.current[index] = element
            }}
            style={hidden ? { opacity: 0 } : undefined}
          >
            <circle cx={review.x} cy={review.y} r={wide ? 11 : 8} fill="var(--highlight)" fillOpacity={0.18} />
            <circle cx={review.x} cy={review.y} r={wide ? 5 : 4} fill="var(--highlight)" />
            {tip === index && <circle cx={review.x} cy={review.y} r={wide ? 14 : 11} fill="none" stroke="var(--highlight)" strokeWidth={1.5} />}
          </g>
        ))}

        <g ref={labelsRef} style={hidden ? { opacity: 0 } : undefined}>
          <path d={curve.savedArea} fill="var(--highlight)" fillOpacity={0.05} stroke="none" />
          {wide && (
            <>
              <text x={withReviewX} y={curve.end.y + 5} fill="var(--highlight)" fontSize={font} fontWeight={600}>
                With review
              </text>
              <text x={withReviewX} y={curve.baselineEnd.y - 4} fill="var(--muted)" fontSize={font}>
                No review
              </text>
            </>
          )}
        </g>
      </svg>

      {!wide && (
        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5 text-highlight">
            <span aria-hidden="true" className="h-0.5 w-4 rounded-pill bg-highlight" />
            With review
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-4 border-t border-dashed border-muted" />
            No review
          </span>
        </div>
      )}

      {curve.reviews.map((review, index) => (
        <button
          key={review.day}
          type="button"
          aria-label={reviewTip(curve.reviews, index)}
          onPointerEnter={(event) => event.pointerType === 'mouse' && setTip(index)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setTip((current) => (current === index ? null : current))}
          onFocus={() => setTip(index)}
          onBlur={() => setTip((current) => (current === index ? null : current))}
          onClick={() => setTip((current) => (current === index ? null : index))}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setTip(null)
          }}
          className="absolute size-11 -translate-x-1/2 -translate-y-1/2 rounded-pill lg:size-8"
          style={{ left: `${(review.x / width) * 100}%`, top: `${(review.y / height) * 100}%` }}
        />
      ))}
      {active && tip !== null && (
        <div
          role="tooltip"
          onPointerEnter={() => setTip(tip)}
          onPointerLeave={(event) => event.pointerType === 'mouse' && setTip(null)}
          className="absolute z-10 w-52 max-w-full rounded-input border border-line bg-surface-2 px-3 py-2 text-xs text-text shadow-menu"
          style={{
            left: `clamp(0px, calc(${(active.x / width) * 100}% - 6.5rem), calc(100% - min(13rem, 100%)))`,
            top: `calc(${(active.y / height) * 100}% + 16px)`,
          }}
        >
          {reviewTip(curve.reviews, tip)}
        </div>
      )}
    </div>
  )
}
