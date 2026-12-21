import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import { FollowButton, SheetCredit } from '../components/sheets/SheetParts'
import { sheetDisplay } from '../components/sheets/sheetDisplay'
import { Badge, Button, buttonClasses, Card, DifficultyBadge, PlatformBadge, ProgressBar, SkeletonBlock } from '../components/ui'
import { useAnnouncer } from '../hooks/useAnnouncer'
import { useProblems } from '../hooks/useProblems'
import { useToast } from '../hooks/useToast'
import { useToday } from '../hooks/useToday'
import { errorMessage } from '../lib/errors'
import { formatDue } from '../lib/format'
import { findProblemForItem, SHEETS, sheetProgress, type SheetItem } from '../lib/sheets'

export default function SheetDetail() {
  const { slug } = useParams()
  const sheet = SHEETS.find((s) => s.slug === slug)
  const { problems, loadError, reload, add } = useProblems()
  const [pending, setPending] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [announcement, announce] = useAnnouncer()
  const { showToast } = useToast()
  const today = useToday()
  const focusKey = useRef<string | null>(null)

  useEffect(() => {
    if (!focusKey.current) return
    document.getElementById(`sheet-item-status-${focusKey.current}`)?.focus()
    focusKey.current = null
  })

  const grouped = useMemo(() => {
    if (!sheet) return []
    const map = new Map<string, SheetItem[]>()
    for (const item of sheet.items) {
      const list = map.get(item.topic) ?? []
      list.push(item)
      map.set(item.topic, list)
    }
    return [...map.entries()]
  }, [sheet])

  if (!sheet) {
    return (
      <>
        <PageHeader title="Sheet not found" />
        <Card className="flex max-w-prose flex-col items-start gap-3">
          <p>There’s no sheet at this address. It may have been renamed.</p>
          <Link to="/sheets" className={buttonClasses('secondary')}>
            See all sheets
          </Link>
        </Card>
      </>
    )
  }

  const { title, badge } = sheetDisplay(sheet)
  const progress = problems ? sheetProgress(problems, sheet) : null
  const progressLabel = progress ? `${progress.added} of ${progress.total} added` : null

  const addItem = async (item: SheetItem) => {
    setPending(item.key)
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => key !== item.key)))
    try {
      const created = await add(
        { title: item.title, url: item.url, platform: item.platform, topic: item.topic, difficulty: item.difficulty, sheetSlug: sheet.slug, sheetItemKey: item.key },
        'okay',
      )
      focusKey.current = item.key
      const dueText = formatDue(created.dueOn, today).toLowerCase()
      announce(`Added ${created.title}. First review ${dueText}.`)
      showToast(dueText === 'tomorrow' ? 'Problem added. First review tomorrow.' : `Problem added. First review ${dueText}.`)
    } catch (cause) {
      setErrors((current) => ({ ...current, [item.key]: errorMessage(cause) }))
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <Link to="/sheets" className="mb-3 inline-flex min-h-11 items-center rounded-input text-sm text-muted hover:text-text lg:mb-4 lg:min-h-0">
        All sheets
      </Link>
      <PageHeader title={title} badge={badge ? <Badge>{badge}</Badge> : undefined} actions={<FollowButton sheet={sheet} />}>
        <SheetCredit sheet={sheet} />
      </PageHeader>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      <div className="sticky top-0 z-10 -mx-4 mb-8 border-b border-line bg-ink/95 px-4 py-3 backdrop-blur-sm sm:-mx-8 sm:px-8">
        <div className="flex flex-col gap-3">
          <div className="flex flex-1 flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-sm">
              <span className="tabular font-medium">{progressLabel ?? `${sheet.items.length} problems`}</span>
              <span className="tabular text-xs text-muted">{`${grouped.length} topics`}</span>
            </div>
            {progress && progressLabel && (
              <ProgressBar value={progress.added} max={progress.total} label={`${title} progress`} valueText={progressLabel} />
            )}
          </div>
          {grouped.length > 1 && (
            <nav aria-label="Jump to topic" className="flex gap-2 overflow-x-auto pb-2">
              {grouped.map(([topic, items]) => {
                const addedCount = problems ? items.filter((item) => Boolean(findProblemForItem(problems, sheet, item))).length : 0
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      const target = document.getElementById(`topic-section-${topic}`)
                      target?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
                    }}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-2 text-xs capitalize text-muted transition-colors duration-150 hover:border-line-strong hover:text-text lg:min-h-8 lg:px-2.5 lg:py-1"
                  >
                    <span>{topic}</span>
                    <span className="tabular text-xs text-subtle">
                      {problems ? `${addedCount}/${items.length}` : items.length}
                    </span>
                  </button>
                )
              })}
            </nav>
          )}
        </div>
      </div>

      {loadError && (
        <Card className="mb-6 flex max-w-prose flex-col items-start gap-3">
          <p role="alert" className="text-sm text-error">
            {loadError}
          </p>
          <Button variant="secondary" onClick={reload}>
            Try again
          </Button>
        </Card>
      )}

      {!problems && !loadError && <SkeletonBlock rows={4} />}

      {problems && (
        <div aria-label={`Problems in ${title}`} className="flex flex-col gap-8">
          {grouped.map(([topic, items]) => (
            <section
              key={topic}
              id={`topic-section-${topic}`}
              aria-labelledby={`topic-${topic}`}
              className="flex scroll-mt-28 flex-col gap-3"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2 id={`topic-${topic}`} className="font-title text-lg capitalize">
                  {topic}
                </h2>
                <span className="tabular text-xs text-muted">{items.length === 1 ? '1 problem' : `${items.length} problems`}</span>
              </div>
              <ol className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
                {items.map((item) => {
                  const existing = findProblemForItem(problems, sheet, item)
                  return (
                    <li
                      key={item.key}
                      className="flex flex-col gap-3 p-4 transition-colors duration-150 hover:bg-surface-2/60 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                    >
                      <div className="flex min-w-0 flex-1 flex-col gap-2">
                        <a href={item.url} target="_blank" rel="noreferrer" className="w-fit rounded-input font-medium [overflow-wrap:anywhere] underline-offset-4 hover:text-highlight hover:underline">
                          {item.title}
                          <span className="sr-only"> (opens in a new tab)</span>
                        </a>
                        <div className="flex flex-wrap items-center gap-2">
                          <PlatformBadge platform={item.platform} />
                          <DifficultyBadge difficulty={item.difficulty} />
                        </div>
                        {errors[item.key] && (
                          <p role="alert" className="text-sm text-error">
                            {errors[item.key]}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 sm:text-right">
                        {existing ? (
                          <p id={`sheet-item-status-${item.key}`} tabIndex={-1} className="rounded-input text-sm text-muted outline-none focus-visible:text-text">
                            In your problems · next review <span className="tabular text-text">{formatDue(existing.dueOn, today).toLowerCase()}</span>
                          </p>
                        ) : (
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={pending === item.key}
                            onClick={() => addItem(item)}
                            aria-label={`Add to my problems: ${item.title}`}
                          >
                            Add to my problems
                          </Button>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ol>
            </section>
          ))}
        </div>
      )}
    </>
  )
}
