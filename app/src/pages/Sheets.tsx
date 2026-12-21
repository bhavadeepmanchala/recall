import { useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '../components/layout/PageHeader'
import { FollowButton, SheetCredit } from '../components/sheets/SheetParts'
import { sheetDisplay } from '../components/sheets/sheetDisplay'
import { Badge, Button, buttonClasses, Card, ProgressBar, SkeletonBlock } from '../components/ui'
import { externalLinkProps, repoLink } from '../config'
import type { Difficulty } from '../data'
import { useAuth } from '../hooks/useAuth'
import { useFollowedSheet } from '../hooks/useFollowedSheet'
import { useProblems } from '../hooks/useProblems'
import { SHEET_ERRORS, SHEETS, sheetProgress } from '../lib/sheets'

const DIFFICULTY_ORDER: Difficulty[] = ['easy', 'medium', 'hard']

const UPCOMING_SHEETS = [
  {
    title: 'NeetCode 150',
    issueNumber: 3,
    level: 'easy' as const,
    meta: '150 problems · 18 topics',
    description: 'Structured roadmap across 18 topic categories. Needs a checked JSON file with author credit.',
  },
  {
    title: 'Striver A2Z',
    issueNumber: 10,
    level: 'medium' as const,
    meta: '450+ problems · topic grouped',
    description: 'Full step-by-step DSA sheet grouped by topic. Needs verified links and difficulty tags.',
  },
] as const

export default function Sheets() {
  const { mode } = useAuth()
  const { problems, loadError, reload } = useProblems()
  const [followed] = useFollowedSheet()
  const [sheets] = useState(() => [...SHEETS].sort((a, b) => Number(b.slug === followed) - Number(a.slug === followed)))

  return (
    <>
      <PageHeader title="Sheets" badge={mode === 'mock' ? <Badge>Demo data</Badge> : undefined}>
        <span>Follow a curated list and add problems to your review queue with one tap.</span>
      </PageHeader>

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

      {!problems && !loadError && <SkeletonBlock rows={2} />}

      {problems && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {sheets.map((sheet) => {
            const progress = sheetProgress(problems, sheet)
            const { title, badge } = sheetDisplay(sheet)
            const split: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 }
            for (const item of sheet.items) split[item.difficulty] += 1
            return (
              <li key={sheet.slug} className="flex flex-col gap-5 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-title text-xl">{title}</h2>
                    {badge && <Badge>{badge}</Badge>}
                  </div>
                  <SheetCredit sheet={sheet} />
                  <div className="flex flex-wrap gap-2">
                    {DIFFICULTY_ORDER.map((d) => (
                      <Badge key={d} tone={d} className="tabular">{`${split[d]} ${d}`}</Badge>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-2 lg:w-64 lg:shrink-0">
                  <span className="tabular text-sm font-medium">{`${progress.added} of ${progress.total} added`}</span>
                  <ProgressBar
                    value={progress.added}
                    max={progress.total}
                    label={`${title} progress`}
                    valueText={`${progress.added} of ${progress.total} added`}
                  />
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                  <FollowButton sheet={sheet} />
                  <Link to={`/sheets/${sheet.slug}`} className={buttonClasses('primary', 'sm')} aria-label={`Open sheet: ${title}`}>
                    Open sheet
                  </Link>
                </div>
              </li>
            )
          })}

          {UPCOMING_SHEETS.map((item) => {
            const href = repoLink(`issues/${item.issueNumber}`)
            return (
              <li key={item.title} className="flex flex-col gap-4 bg-ink-elevated/45 p-5 sm:p-6 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h2 className="font-title text-xl text-text">{item.title}</h2>
                    <Badge>Needs a contributor</Badge>
                    <Badge tone={item.level} className="tabular">{`Issue #${item.issueNumber}`}</Badge>
                  </div>
                  <p className="text-sm text-muted">{item.description}</p>
                </div>
                <span className="tabular text-xs text-muted lg:w-64 lg:shrink-0">{item.meta}</span>
                <div className="flex shrink-0 items-center">
                  <a
                    href={href}
                    {...externalLinkProps()}
                    aria-label={`View issue #${item.issueNumber} for ${item.title}`}
                    className={buttonClasses('secondary', 'sm')}
                  >
                    View issue
                  </a>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {SHEET_ERRORS.length > 0 && (
        <Card className="mt-6 flex max-w-prose flex-col gap-2">
          <h2 className="font-medium">Some sheet files were skipped</h2>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted">
            {SHEET_ERRORS.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          <p className="text-sm text-muted">Fix these files in the sheets folder, then reload.</p>
        </Card>
      )}
    </>
  )
}
