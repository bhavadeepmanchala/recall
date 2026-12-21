import { useEffect, useMemo, useRef, useState } from 'react'
import { useMediaQuery, usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'
import { formatInterval } from '../../lib/format'
import { applyReview, initialSchedule, previewIntervals, RATING_LABELS, RATINGS } from '../../lib/scheduler'
import { Badge, DifficultyBadge, MiniCurve, PlatformBadge } from '../ui'

const SAMPLE_TITLE = 'Two Sum'

const BEATS = [
  {
    headline: 'Two Sum comes due on Today.',
    detail: 'Only problems at the edge of forgetting appear in your queue.',
  },
  {
    headline: 'Four ratings preview the exact next interval.',
    detail: 'Again, Hard, Good, and Easy each calculate the real schedule gap before you tap.',
  },
  {
    headline: 'You recall the approach and tap Good.',
    detail: 'One tap updates ease and interval — no dates to pick by hand.',
  },
  {
    headline: 'The card collapses out of the queue.',
    detail: 'Reviewed 1 of 1. Nothing else left until it is actually due.',
  },
] as const

/**
 * Chapter 2: Pinned ~250vh scrollytelling chapter.
 * Uses GSAP ScrollTrigger (`pin: true`, `scrub: 0.7`) to play one Today card
 * through appearance -> rating preview -> Good press -> collapse -> cleared state.
 */
export function LoopSection() {
  const reducedMotion = usePrefersReducedMotion()
  const desktop = useMediaQuery('(min-width: 1024px) and (min-height: 680px) and (hover: hover) and (pointer: fine)')
  const [gsapFailed, setGsapFailed] = useState(false)
  const pinned = desktop && !reducedMotion && !gsapFailed

  const init = useMemo(() => initialSchedule('okay', '2026-01-01'), [])
  const intervals = useMemo(() => previewIntervals(init), [init])
  const afterGood = useMemo(() => applyReview(init, 3, '2026-01-03'), [init])
  const nextLabel = formatInterval(afterGood.intervalDays)

  const pinRef = useRef<HTMLDivElement>(null)
  const railFillRef = useRef<HTMLDivElement>(null)
  const beatRefs = useRef<(HTMLLIElement | null)[]>([])
  const cardRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const goodRef = useRef<HTMLSpanElement>(null)
  const clearedRef = useRef<HTMLDivElement>(null)
  const counterRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const element = pinRef.current
    if (!pinned || !element) return
    let cancelled = false
    let revert: (() => void) | undefined

    const windows: readonly [number, number][] = [
      [0, 0.25],
      [0.25, 0.52],
      [0.52, 0.76],
      [0.76, 1.01],
    ]

    const applyProgress = (progress: number) => {
      const p = Math.min(1, Math.max(0, progress))

      if (railFillRef.current) railFillRef.current.style.transform = `scaleY(${p.toFixed(4)})`

      // Narration cross-fade (only one beat visible at a time)
      beatRefs.current.forEach((li, idx) => {
        if (!li) return
        const [start, end] = windows[idx] ?? [0, 1]
        const isFirst = idx === 0
        const isLast = idx === BEATS.length - 1
        const fade = 0.055
        let opacity = 0
        let yOffset = 16

        if (p >= start && p < end) {
          const enter = isFirst ? 1 : Math.min(1, (p - start) / fade)
          const leave = isLast ? 1 : Math.min(1, (end - p) / fade)
          opacity = Math.min(enter, leave)
          yOffset = p < start + fade && !isFirst ? (1 - enter) * 16 : p > end - fade && !isLast ? -(1 - leave) * 16 : 0
        }
        li.style.opacity = opacity.toFixed(3)
        li.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0)`
      })

      // Stage 1 (0..0.24): card starts visible and settles in center
      const enterCard = Math.min(1, p / 0.14)
      // Stage 2 (0.20..0.48): rating buttons reveal
      const showBar = Math.min(1, Math.max(0, (p - 0.18) / 0.16))
      // Stage 3 (0.48..0.66): Good button press state
      const pressed = p >= 0.48
      const pressBounce = p >= 0.48 && p < 0.66 ? Math.sin(((p - 0.48) / 0.18) * Math.PI) : 0
      // Stage 4 (0.66..0.78 card out -> 0.79..0.93 cleared card in): clean handoff without overlap
      const collapse = Math.min(1, Math.max(0, (p - 0.66) / 0.12))

      if (cardRef.current) {
        const y = (1 - enterCard) * 10 - collapse * 28
        const s = 0.99 + enterCard * 0.01 - collapse * 0.04
        cardRef.current.style.opacity = (1 - collapse).toFixed(3)
        cardRef.current.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) scale(${s.toFixed(3)})`
      }

      if (barRef.current) {
        barRef.current.style.opacity = showBar.toFixed(3)
        barRef.current.style.transform = `translate3d(0, ${((1 - showBar) * 10).toFixed(1)}px, 0)`
      }

      if (goodRef.current) {
        goodRef.current.dataset.pressed = pressed ? 'true' : 'false'
        goodRef.current.style.transform = `scale(${(1 - pressBounce * 0.05).toFixed(3)})`
      }

      if (clearedRef.current) {
        const showCleared = Math.min(1, Math.max(0, (p - 0.79) / 0.14))
        clearedRef.current.style.opacity = showCleared.toFixed(3)
        clearedRef.current.style.transform = `translate3d(0, ${((1 - showCleared) * 14).toFixed(1)}px, 0)`
      }

      if (counterRef.current) {
        counterRef.current.textContent = p >= 0.79 ? 'Reviewed 1 of 1 · Card leaves Today queue' : 'Reviewed 0 of 1 · 1 due today'
      }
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
              end: () => `+=${Math.round(window.innerHeight * 1.5)}`,
              pin: true,
              scrub: 0.7,
              anticipatePin: 1,
              invalidateOnRefresh: true,
              refreshPriority: 1,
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
  }, [pinned, nextLabel])

  return (
    <section id="the-loop" tabIndex={-1} aria-labelledby="the-loop-title" className="scroll-mt-16 border-t border-line outline-none">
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
            <h2 id="the-loop-title" className="text-sm font-medium text-highlight">
              Chapter 2 · The daily loop
            </h2>
          </div>
          <span className="text-xs text-muted">Sample problem.</span>
        </div>

        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
          {/* Left: continuous yellow rail + single active narration beat + live counter */}
          <div className="relative flex flex-col gap-6 pl-6">
            <div aria-hidden="true" className="absolute top-1 bottom-1 left-0 w-0.5 rounded-pill bg-line">
              <div
                ref={railFillRef}
                className="h-full w-full origin-top rounded-pill bg-highlight"
                style={{ transform: pinned ? 'scaleY(0)' : 'scaleY(1)' }}
              />
            </div>

            {pinned ? (
              <ol className="relative min-h-[12rem]" aria-label="Daily review loop steps">
                {BEATS.map((beat, idx) => (
                  <li
                    key={beat.headline}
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
              <ol className="divide-y divide-line border-y border-line" aria-label="Daily review loop steps">
                {BEATS.map((beat) => (
                  <li key={beat.headline} className="flex flex-col gap-1 py-4">
                    <h3 className="font-title text-lg text-text">{beat.headline}</h3>
                    <p className="text-sm text-muted">{beat.detail}</p>
                  </li>
                ))}
              </ol>
            )}

            {pinned && (
              <div className="rounded-card border border-line bg-surface px-4 py-3">
                <p ref={counterRef} className="tabular text-sm font-medium text-highlight">
                  Reviewed 0 of 1 · 1 due today
                </p>
              </div>
            )}
          </div>

          {/* Right: Today card aligned with Chapter 1's right column */}
          <div className="relative flex min-h-[18rem] w-full items-center">
            {pinned ? (
              <>
                <div
                  ref={clearedRef}
                  className="absolute inset-0 flex flex-col justify-center gap-4 rounded-card border border-highlight/40 bg-surface p-6 will-change-[transform,opacity]"
                  style={{ opacity: 0 }}
                >
                  <MiniCurve />
                  <div className="flex flex-col gap-1">
                    <p className="font-title text-2xl text-balance text-text">{`Reviewed 1 of 1. Next review in ${nextLabel}.`}</p>
                    <p className="text-sm text-muted">Two Sum leaves Today until the curve begins to dip again.</p>
                  </div>
                </div>

                <div
                  ref={cardRef}
                  className="relative flex w-full flex-col gap-4 rounded-card border border-line border-l-2 border-l-highlight bg-surface p-6 shadow-menu will-change-[transform,opacity]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-2">
                      <p className="font-title text-xl text-text">{SAMPLE_TITLE}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        <PlatformBadge platform="leetcode" />
                        <DifficultyBadge difficulty="easy" />
                        <span className="text-xs text-muted">arrays</span>
                      </div>
                    </div>
                    <Badge tone="medium">Due today</Badge>
                  </div>

                  <div
                    ref={barRef}
                    className="grid grid-cols-4 overflow-hidden rounded-input border border-line bg-surface-2 will-change-[transform,opacity]"
                    style={{ opacity: 0 }}
                  >
                    {RATINGS.map((rating, i) => (
                      <span
                        key={rating}
                        ref={rating === 3 ? goodRef : undefined}
                        data-pressed="false"
                        className={cn(
                          'flex flex-col items-center py-3 transition-colors duration-150 data-[pressed=true]:bg-highlight data-[pressed=true]:text-highlight-ink',
                          i > 0 && 'border-l border-line',
                        )}
                      >
                        <span className="text-sm font-medium">{RATING_LABELS[rating]}</span>
                        <span className="tabular text-xs opacity-80">{formatInterval(intervals[rating])}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="flex w-full flex-col gap-4 rounded-card border border-line bg-surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-2">
                    <p className="font-title text-xl text-text">{SAMPLE_TITLE}</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <PlatformBadge platform="leetcode" />
                      <DifficultyBadge difficulty="easy" />
                      <span className="text-xs text-muted">arrays</span>
                    </div>
                  </div>
                  <Badge tone="highlight">Rated Good</Badge>
                </div>
                <div className="grid grid-cols-4 overflow-hidden rounded-input border border-line bg-surface-2">
                  {RATINGS.map((rating, i) => (
                    <span
                      key={rating}
                      className={cn(
                        'flex flex-col items-center py-2.5',
                        i > 0 && 'border-l border-line',
                        rating === 3 && 'bg-highlight text-highlight-ink',
                      )}
                    >
                      <span className="text-xs font-medium sm:text-sm">{RATING_LABELS[rating]}</span>
                      <span className="tabular text-xs opacity-80">{formatInterval(intervals[rating])}</span>
                    </span>
                  ))}
                </div>
                <div className="flex flex-col gap-3 border-t border-line pt-4">
                  <MiniCurve />
                  <p className="text-sm font-medium text-balance text-text">{`Reviewed 1 of 1. Next review in ${nextLabel}.`}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
