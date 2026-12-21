import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link } from 'react-router'
import { externalLinkProps, repoLink } from '../../config'
import type { Difficulty } from '../../data/repository'
import { cn } from '../../lib/cn'
import { SHEETS } from '../../lib/sheets'
import { Badge, buttonClasses } from '../ui'

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard']

function getBlind75Summary() {
  const sheet = SHEETS.find((s) => s.slug === 'blind75-sample')
  if (!sheet) return null
  const split: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 }
  for (const item of sheet.items) split[item.difficulty] += 1
  return {
    slug: sheet.slug,
    count: sheet.items.length,
    split,
    examples: sheet.items.slice(0, 3).map((i) => i.title),
  }
}

interface CoverflowEntry {
  name: string
  fullCount: string
  issueLabel?: string
  description: string
  blind75?: NonNullable<ReturnType<typeof getBlind75Summary>>
}

/**
 * 3D Coverflow Gallery (Originkit pattern, written for Recall):
 * Blind 75 uses real data from sheets/blind75.sample.json; NeetCode 150
 * and Striver A2Z show honest "Needs a contributor" cards.
 */
export default function SheetsSection() {
  const blind75 = getBlind75Summary()
  const entries: CoverflowEntry[] = [
    {
      name: 'Blind 75',
      fullCount: '75',
      description: 'The classic interview list. Adding the remaining 60 problems is an open starter issue.',
      blind75: blind75 ?? undefined,
    },
    {
      name: 'NeetCode 150',
      fullCount: '150',
      issueLabel: 'Issue #3 · Easy',
      description: 'Structured roadmap across 18 topic categories. Needs a checked JSON file with author credit.',
    },
    {
      name: 'Striver A2Z',
      fullCount: '450+',
      issueLabel: 'Issue #10 · Medium',
      description: 'Full step-by-step DSA sheet grouped by topic. Needs verified links and difficulty tags.',
    },
  ]

  const [active, setActive] = useState(0)
  const pointerStart = useRef<number | null>(null)
  const swiped = useRef(false)
  const last = entries.length - 1
  const go = (index: number) => setActive(Math.max(0, Math.min(last, index)))

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'ArrowLeft') go(active - 1)
    else if (event.key === 'ArrowRight') go(active + 1)
    else return
    event.preventDefault()
  }

  const onPointerDown = (event: PointerEvent) => {
    pointerStart.current = event.clientX
    swiped.current = false
  }

  const onPointerUp = (event: PointerEvent) => {
    if (pointerStart.current === null) return
    const delta = event.clientX - pointerStart.current
    pointerStart.current = null
    if (Math.abs(delta) > 40) {
      swiped.current = true
      go(active + (delta < 0 ? 1 : -1))
    }
  }

  return (
    <div className="mx-auto flex max-w-landing flex-col gap-10 px-4 py-20 sm:px-8 sm:py-24">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <h2 id="sheets-title" className="font-title text-2xl text-balance sm:text-3xl">
            Follow a sheet
          </h2>
          <p className="max-w-prose text-muted">
            Curated lists live as plain JSON in the repository. Add any item to your schedule with one tap.
          </p>
        </div>
        <Link to="/sheets" className="text-sm text-highlight underline-offset-4 hover:underline">
          Browse sheets in app
        </Link>
      </div>

      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="Sheets"
        onKeyDown={onKeyDown}
        className="flex flex-col items-center gap-6"
      >
        <div
          className="relative h-[29rem] w-full touch-pan-y overflow-hidden select-none [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] [perspective:1200px] sm:[mask-image:none]"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (pointerStart.current = null)}
        >
          {entries.map((entry, index) => {
            const offset = index - active
            const distance = Math.abs(offset)
            const isActive = offset === 0
            return (
              <article
                key={entry.name}
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${entries.length}: ${entry.name}`}
                aria-hidden={!isActive}
                onClick={() => {
                  if (!isActive && !swiped.current) go(index)
                }}
                className={cn(
                  'absolute top-0 left-1/2 flex h-full w-[17.5rem] flex-col gap-4 overflow-hidden rounded-card border bg-surface p-6 transition-[transform,opacity,border-color] duration-500 ease-out [backface-visibility:hidden] sm:w-[21rem]',
                  isActive ? 'border-highlight/60 shadow-menu' : 'cursor-pointer border-line',
                  distance > 1 && 'pointer-events-none',
                )}
                style={{
                  transform: `translateX(calc(-50% + ${offset * 70}%)) translateZ(${-distance * 150}px) rotateY(${offset * -34}deg)`,
                  opacity: distance > 1 ? 0 : isActive ? 1 : 0.55,
                  zIndex: entries.length - distance,
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone={entry.blind75 ? 'highlight' : 'neutral'}>
                    {entry.blind75 ? 'Starter file' : 'Needs a contributor'}
                  </Badge>
                  <span className="tabular text-xs text-muted">
                    {entry.blind75 ? `${entry.blind75.count} of 75 problems in this file` : `${entry.fullCount} problems`}
                  </span>
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="font-title text-2xl">{entry.name}</h3>
                  <p className="text-sm text-muted">{entry.description}</p>
                </div>

                {entry.blind75 ? (
                  <>
                    <div className="flex flex-wrap gap-2">
                      {DIFFICULTY_ORDER.map((d) => (
                        <Badge key={d} tone={d} className="tabular">{`${entry.blind75?.split[d] ?? 0} ${d}`}</Badge>
                      ))}
                    </div>
                    <ul className="divide-y divide-line border-t border-line text-sm">
                      {entry.blind75.examples.map((title) => (
                        <li key={title} className="truncate py-1.5">
                          {title}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto pt-1">
                      <Link to={`/sheets/${entry.blind75.slug}`} className={buttonClasses('secondary', 'sm')}>
                        Open Blind 75
                      </Link>
                    </div>
                  </>
                ) : (
                  <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-4">
                    <span className="text-xs text-muted">{entry.issueLabel}</span>
                    <a
                      href={repoLink('issues')}
                      {...externalLinkProps()}
                      className={buttonClasses('secondary', 'sm')}
                    >
                      View issue
                    </a>
                  </div>
                )}
              </article>
            )
          })}
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => active > 0 && go(active - 1)}
            aria-disabled={active === 0}
            aria-label="Previous sheet"
            className="grid size-11 place-items-center rounded-pill border border-line text-text transition-colors duration-150 hover:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10 3L5 8l5 5" />
            </svg>
          </button>
          <div className="flex gap-2" aria-hidden="true">
            {entries.map((entry, index) => (
              <span
                key={entry.name}
                className={cn('h-1.5 rounded-pill transition-[width,background-color] duration-300', index === active ? 'w-6 bg-highlight' : 'w-1.5 bg-line')}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => active < last && go(active + 1)}
            aria-disabled={active === last}
            aria-label="Next sheet"
            className="grid size-11 place-items-center rounded-pill border border-line text-text transition-colors duration-150 hover:bg-surface-2 aria-disabled:cursor-default aria-disabled:opacity-40 aria-disabled:hover:bg-transparent"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 3l5 5-5 5" />
            </svg>
          </button>
        </div>
        <p className="text-xs text-muted">Click side cards or drag</p>
        <p className="sr-only" aria-live="polite">
          {`Showing ${entries[active]?.name ?? ''}, ${active + 1} of ${entries.length}`}
        </p>
      </div>
    </div>
  )
}
