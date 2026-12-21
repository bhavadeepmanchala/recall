import { useEffect, useMemo, useRef, useState } from 'react'
import { useMediaQuery, usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { buildCurve, FIRST_INTERVAL_DAYS, SCHEDULER_REVIEWS, TOTAL_DAYS } from '../../lib/curve'

interface NarrationBeat {
  day: number
  headline: string
  detail: string
  gapAfter: string
}

const DESKTOP_FRAME = { width: 640, height: 300, padding: { top: 30, right: 112, bottom: 38, left: 46 } }
const MOBILE_FRAME = { width: 288, height: 184, padding: { top: 22, right: 16, bottom: 30, left: 42 } }

/**
 * Chapter 1: Pinned ~300vh scrollytelling chapter.
 * Uses GSAP ScrollTrigger (`pin: true`, `scrub: 0.7`). Only one narration beat
 * is visible at a time (cross-fading with transform + opacity) while the
 * scheduler-computed curve draws from Day 0 to Day 55.
 */
export function CurveSection() {
  const reducedMotion = usePrefersReducedMotion()
  const compact = useMediaQuery('(max-width: 639px)')
  const desktop = useMediaQuery('(min-width: 1024px) and (min-height: 680px) and (hover: hover) and (pointer: fine)')
  const [gsapFailed, setGsapFailed] = useState(false)
  const pinned = desktop && !reducedMotion && !gsapFailed

  const firstInterval = FIRST_INTERVAL_DAYS
  const reviews = SCHEDULER_REVIEWS
  const frame = compact ? MOBILE_FRAME : DESKTOP_FRAME
  const geom = useMemo(() => buildCurve(frame), [frame])

  const beats: NarrationBeat[] = useMemo(() => {
    const r0 = reviews[0]
    const r1 = reviews[1]
    const r2 = reviews[2]
    const r3 = reviews[3]
    return [
      {
        day: 0,
        headline: 'Day 0. You solve Two Sum. You know it perfectly.',
        detail: `Logged as Okay. Recall schedules your first review in ${firstInterval} days.`,
        gapAfter: `${firstInterval}d`,
      },
      {
        day: r0?.day ?? 2,
        headline: `Day ${r0?.day ?? 2}. It is already slipping.`,
        detail: `A yellow review dot lands just in time. One Good rating lifts recall back to 100%, with ${r0?.intervalAfter ?? 5} days until the next check.`,
        gapAfter: `${r0?.intervalAfter ?? 5}d`,
      },
      {
        day: r1?.day ?? 7,
        headline: `Day ${r1?.day ?? 7}. Second review. The gap is longer this time.`,
        detail: `Each recovery decays slower than the last. Next interval stretches to ${r1?.intervalAfter ?? 13} days.`,
        gapAfter: `${r1?.intervalAfter ?? 13}d`,
      },
      {
        day: r2?.day ?? 20,
        headline: `Day ${r2?.day ?? 20}. Third review. Holding steady across weeks.`,
        detail: `You still recall the approach cleanly. The scheduler pushes the next review out ${r2?.intervalAfter ?? 33} days.`,
        gapAfter: `${r2?.intervalAfter ?? 33}d`,
      },
      {
        day: r3?.day ?? 53,
        headline: `Day ${r3?.day ?? 53}. Four reviews, and it is yours for good.`,
        detail: `Next review lands in ${r3?.intervalAfter ?? 83} days, while the unreviewed curve fell to near zero weeks ago.`,
        gapAfter: `${r3?.intervalAfter ?? 83}d`,
      },
    ]
  }, [firstInterval, reviews])

  const pinRef = useRef<HTMLDivElement>(null)
  const railFillRef = useRef<HTMLDivElement>(null)
  const beatRefs = useRef<(HTMLLIElement | null)[]>([])
  const pathRef = useRef<SVGPathElement>(null)
  const baseRef = useRef<SVGPathElement>(null)
  const endLabelsRef = useRef<SVGGElement>(null)
  const dotRefs = useRef<(SVGGElement | null)[]>([])
  const dayRef = useRef<HTMLSpanElement>(null)
  const reviewCountRef = useRef<HTMLSpanElement>(null)
  const recallRef = useRef<HTMLSpanElement>(null)
  const gapRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = pinRef.current
    if (!pinned || !element) return
    let cancelled = false
    let revert: (() => void) | undefined

    const stops = [0, 0.14, 0.34, 0.58, 0.84, 1] as const
    const dayStops = [0, ...(reviews.map((r) => r.day)), TOTAL_DAYS] as const
    const windows: readonly [number, number][] = [
      [stops[0], stops[1]],
      [stops[1], stops[2]],
      [stops[2], stops[3]],
      [stops[3], stops[4]],
      [stops[4], 1.01],
    ]

    const dayAtProgress = (p: number) => {
      for (let i = 0; i < stops.length - 1; i += 1) {
        const s0 = stops[i] ?? 0
        const s1 = stops[i + 1] ?? 1
        if (p <= s1 || i === stops.length - 2) {
          const d0 = dayStops[i] ?? 0
          const d1 = dayStops[i + 1] ?? TOTAL_DAYS
          const t = s1 > s0 ? Math.max(0, Math.min(1, (p - s0) / (s1 - s0))) : 1
          return d0 + (d1 - d0) * t
        }
      }
      return TOTAL_DAYS
    }

    const applyProgress = (progress: number) => {
      const p = Math.min(1, Math.max(0, progress))
      const simDay = dayAtProgress(p)
      const currentDay = Math.round(simDay)

      if (dayRef.current) dayRef.current.textContent = String(currentDay).padStart(2, '0')
      if (recallRef.current) recallRef.current.textContent = `${Math.round(geom.retentionAt(simDay) * 100)}%`
      if (railFillRef.current) railFillRef.current.style.transform = `scaleY(${p.toFixed(4)})`

      if (pathRef.current) {
        const drawnLen = geom.lengthAtDay(simDay)
        pathRef.current.style.strokeDashoffset = String(Math.max(0, geom.totalLength - drawnLen))
      }
      if (baseRef.current) {
        baseRef.current.style.strokeDashoffset = String(geom.baselineLength * (1 - Math.min(1, simDay / 16)))
      }
      if (endLabelsRef.current) {
        endLabelsRef.current.style.opacity = p > 0.88 ? String(Math.min(1, (p - 0.88) / 0.1)) : '0'
      }

      let reviewsLanded = 0
      geom.reviews.forEach((dot, idx) => {
        const el = dotRefs.current[idx]
        const reached = simDay >= dot.day - 0.01
        if (reached) reviewsLanded += 1
        if (!el) return
        el.style.opacity = reached ? '1' : '0'
        el.style.transform = reached ? 'scale(1)' : 'scale(0.55)'
      })
      if (reviewCountRef.current) reviewCountRef.current.textContent = `${reviewsLanded} of ${reviews.length}`

      let activeIdx = 0
      windows.forEach(([start, end], idx) => {
        if (p >= start && p < end) activeIdx = idx
      })
      if (gapRef.current) gapRef.current.textContent = beats[activeIdx]?.gapAfter ?? `${firstInterval}d`

      beatRefs.current.forEach((li, idx) => {
        if (!li) return
        const [start, end] = windows[idx] ?? [0, 1]
        const isFirst = idx === 0
        const isLast = idx === beats.length - 1
        const fade = 0.045
        let opacity = 0
        let yOffset = 18

        if (p >= start && p < end) {
          const enter = isFirst ? 1 : Math.min(1, (p - start) / fade)
          const leave = isLast ? 1 : Math.min(1, (end - p) / fade)
          opacity = Math.min(enter, leave)
          yOffset = p < start + fade && !isFirst ? (1 - enter) * 18 : p > end - fade && !isLast ? -(1 - leave) * 18 : 0
        }

        li.style.opacity = opacity.toFixed(3)
        li.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`
      })
    }

    applyProgress(0)

    Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
      .then(([{ gsap }, { ScrollTrigger }]) => {
        if (cancelled) return
        gsap.registerPlugin(ScrollTrigger)
        const proxy = { p: 0 }
        const context = gsap.context(() => {
          gsap.to(proxy, {
            p: 1,
            ease: 'none',
            onUpdate: () => applyProgress(proxy.p),
            scrollTrigger: {
              trigger: element,
              start: 'top 76px',
              end: () => `+=${Math.round(window.innerHeight * 2)}`,
              pin: true,
              scrub: 0.7,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              refreshPriority: 2,
            },
          })
        }, element)
        ScrollTrigger.refresh()
        document.fonts?.ready?.then(() => {
          if (!cancelled) ScrollTrigger.refresh()
        })
        const onResize = () => {
          if (!cancelled) ScrollTrigger.refresh()
        }
        window.addEventListener('resize', onResize, { passive: true })
        revert = () => {
          window.removeEventListener('resize', onResize)
          context.revert()
          ScrollTrigger.refresh()
        }
      })
      .catch(() => {
        if (!cancelled) setGsapFailed(true)
      })

    return () => {
      cancelled = true
      revert?.()
    }
  }, [pinned, geom, beats, reviews, firstInterval])

  return (
    <section id="the-curve" tabIndex={-1} aria-labelledby="the-curve-title" className="scroll-mt-16 border-t border-line outline-none">
      <div
        key={pinned ? 'pinned' : 'static'}
        ref={pinRef}
        className={
          pinned
            ? 'mx-auto flex min-h-[calc(100dvh-4.75rem)] max-w-landing flex-col justify-center gap-6 px-4 py-8 sm:px-8'
            : 'mx-auto flex max-w-landing flex-col gap-10 px-4 py-20 sm:px-8 sm:py-24'
        }
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="size-2 rounded-pill bg-highlight" aria-hidden="true" />
            <h2 id="the-curve-title" className="text-sm font-medium text-highlight">
              Chapter 1 · The curve decays
            </h2>
          </div>
          <span className="text-xs text-muted">Illustrative model, not your data.</span>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          {/* Left: continuous yellow rail + single active narration beat */}
          <div className="relative pl-6">
            <div aria-hidden="true" className="absolute top-1 bottom-1 left-0 w-0.5 rounded-pill bg-line">
              <div
                ref={railFillRef}
                className="h-full w-full origin-top rounded-pill bg-highlight"
                style={{ transform: pinned ? 'scaleY(0)' : 'scaleY(1)' }}
              />
            </div>

            {pinned ? (
              <ol className="relative min-h-[15rem]" aria-label="Forgetting curve story steps">
                {beats.map((beat, idx) => (
                  <li
                    key={beat.day}
                    ref={(el) => {
                      beatRefs.current[idx] = el
                    }}
                    className="absolute inset-0 flex flex-col justify-center gap-3 will-change-[transform,opacity]"
                    style={{ opacity: idx === 0 ? 1 : 0 }}
                  >
                    <p className="font-title text-2xl leading-tight text-balance text-text sm:text-[2rem]">{beat.headline}</p>
                    <p className="max-w-prose text-base text-muted">{beat.detail}</p>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="divide-y divide-line border-y border-line" aria-label="Forgetting curve story steps">
                {beats.map((beat) => (
                  <li key={beat.day} className="flex flex-col gap-1 py-4">
                    <h3 className="font-title text-lg text-text">{beat.headline}</h3>
                    <p className="text-sm text-muted">{beat.detail}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>

          {/* Right: fixed forgetting curve telemetry visual */}
          <div className="flex flex-col gap-4 rounded-card border border-line bg-surface p-5 sm:p-6">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-line pb-4 sm:grid-cols-4 sm:gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted">Day</span>
                <span ref={dayRef} className="tabular font-title text-2xl whitespace-nowrap text-highlight sm:text-3xl">
                  {pinned ? '00' : String(TOTAL_DAYS)}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted">Reviews</span>
                <span ref={reviewCountRef} className="tabular font-title text-2xl whitespace-nowrap text-text sm:text-3xl">
                  {pinned ? `0 of ${reviews.length}` : `${reviews.length} of ${reviews.length}`}
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs text-muted">Recall</span>
                <span ref={recallRef} className="tabular font-title text-2xl whitespace-nowrap text-text sm:text-3xl">
                  {pinned ? '100%' : `${Math.round(geom.retentionAt(TOTAL_DAYS) * 100)}%`}
                </span>
              </div>
              <div className="flex flex-col gap-0.5 sm:text-right">
                <span className="text-xs text-muted">Next gap</span>
                <span ref={gapRef} className="tabular font-title text-2xl whitespace-nowrap text-text sm:text-3xl">
                  {pinned ? `${firstInterval}d` : beats[beats.length - 1]?.gapAfter}
                </span>
              </div>
            </div>

            <svg
              role="img"
              aria-label={`Scheduler forgetting curve across 55 days with reviews on days ${reviews.map((r) => r.day).join(', ')}`}
              viewBox={`0 0 ${frame.width} ${frame.height}`}
              className="block h-auto w-full overflow-visible"
            >
              {[
                { y: geom.topY, label: '100%', dash: '2 6' },
                { y: geom.midY, label: '50%', dash: '2 6' },
                { y: geom.bottomY, label: '0%', dash: undefined },
              ].map((g) => (
                <g key={g.label}>
                  <line x1={frame.padding.left} x2={frame.width - frame.padding.right} y1={g.y} y2={g.y} stroke="var(--line)" strokeDasharray={g.dash} />
                  <text x={frame.padding.left - 8} y={g.y + 4} fill="var(--muted)" fontSize={compact ? 13 : 14} textAnchor="end" className="tabular">
                    {g.label}
                  </text>
                </g>
              ))}

              {geom.reviews.map((dot) => (
                <text key={dot.day} x={dot.x} y={geom.bottomY + 22} fill="var(--muted)" fontSize={compact ? 13 : 14} textAnchor="middle" className="tabular">
                  {compact ? `D${dot.day}` : `Day ${dot.day}`}
                </text>
              ))}

              <path
                ref={baseRef}
                d={geom.baselinePath}
                fill="none"
                stroke="var(--muted)"
                strokeOpacity={0.45}
                strokeWidth={1.5}
                strokeDasharray={geom.baselineLength}
                strokeDashoffset={pinned ? geom.baselineLength : 0}
              />
              <path
                ref={pathRef}
                d={geom.path}
                fill="none"
                stroke="var(--highlight)"
                strokeWidth={3}
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray={geom.totalLength}
                strokeDashoffset={pinned ? geom.totalLength : 0}
              />

              {geom.reviews.map((dot, idx) => (
                <g
                  key={dot.day}
                  ref={(el) => {
                    dotRefs.current[idx] = el
                  }}
                  style={
                    pinned
                      ? {
                          opacity: 0,
                          transformOrigin: `${dot.x}px ${dot.y}px`,
                          transition: 'opacity 180ms ease-out, transform 220ms cubic-bezier(0.2, 0.8, 0.2, 1)',
                        }
                      : undefined
                  }
                >
                  <circle cx={dot.x} cy={dot.y} r={compact ? 8 : 10} fill="var(--highlight)" fillOpacity={0.2} />
                  <circle cx={dot.x} cy={dot.y} r={compact ? 4 : 4.5} fill="var(--highlight)" />
                </g>
              ))}

              {!compact && (
                <g ref={endLabelsRef} style={{ opacity: pinned ? 0 : 1 }}>
                  <text
                    x={Math.max(geom.end.x + 14, (geom.reviews.at(-1)?.x ?? geom.end.x) + 18)}
                    y={geom.end.y + 6}
                    fill="var(--highlight)"
                    fontSize={14}
                    fontWeight={600}
                  >
                    With review
                  </text>
                  <text
                    x={Math.max(geom.baselineEnd.x + 14, (geom.reviews.at(-1)?.x ?? geom.baselineEnd.x) + 18)}
                    y={geom.baselineEnd.y - 4}
                    fill="var(--muted)"
                    fontSize={14}
                  >
                    Without review
                  </text>
                </g>
              )}
            </svg>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              {compact && (
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5 text-highlight">
                    <span aria-hidden="true" className="h-0.5 w-3.5 rounded-pill bg-highlight" />
                    With review
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-0.5 w-3.5 border-t border-dashed border-muted" />
                    Without review
                  </span>
                </div>
              )}
              <p className="ml-auto">Illustrative model, not your data.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
