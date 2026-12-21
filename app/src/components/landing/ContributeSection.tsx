import { useState, type CSSProperties } from 'react'
import './landing.css'
import { externalLinkProps, REPO_FOLDER, repoLink, REPO_URL } from '../../config'
import { STARTER_ISSUES, type IssueLevel } from '../../data/issues'
import { useMediaQuery, usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { Badge, buttonClasses } from '../ui'
import { ReactiveGrid } from './ReactiveGrid'

const LEVELS: { level: IssueLevel; label: string; hint: string }[] = [
  { level: 'easy', label: 'Easy', hint: 'A few hours, good first issue' },
  { level: 'medium', label: 'Medium', hint: 'A day or two' },
  { level: 'hard', label: 'Hard', hint: 'Needs design thinking' },
]

const TONE: Record<IssueLevel, 'easy' | 'medium' | 'hard'> = {
  easy: 'easy',
  medium: 'medium',
  hard: 'hard',
}

const STATIC_GRID: CSSProperties = {
  backgroundImage: 'linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px)',
  backgroundSize: '36px 36px',
  maskImage: 'radial-gradient(ellipse 80% 70% at 50% 30%, black 20%, transparent 80%)',
  opacity: 0.35,
}

export default function ContributeSection() {
  const reducedMotion = usePrefersReducedMotion()
  const finePointer = useMediaQuery('(pointer: fine)')
  const coarsePointer = useMediaQuery('(pointer: coarse)')
  const [copied, setCopied] = useState(false)

  const cloneTarget = `${REPO_URL}.git`
  const snippet = [
    `git clone ${cloneTarget}`,
    `cd ${REPO_FOLDER}/app`,
    'npm install',
    'npm run dev',
    '# runs in demo mode, no account needed',
  ].join('\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable in restricted contexts; leave text selectable.
    }
  }

  return (
    <div className="relative isolate overflow-hidden py-20 sm:py-24">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" style={STATIC_GRID} />
      {!reducedMotion && finePointer && !coarsePointer && (
        <div className="pointer-events-none absolute inset-0 -z-10">
          <ReactiveGrid />
        </div>
      )}

      <div className="relative z-10 mx-auto flex max-w-landing flex-col gap-12 px-4 sm:px-8">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-12">
          <div className="flex flex-col items-start gap-4">
            <h2 id="contribute-title" className="font-title text-2xl text-balance sm:text-3xl">
              Built in the open
            </h2>
            <p className="max-w-prose text-muted">
              Recall is MIT-licensed and split into small starter issues across sheets, importers, and UI polish.
              Everything runs locally in demo mode without keys or accounts.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href={repoLink('issues')} {...externalLinkProps()} className={buttonClasses('primary')}>
                Browse issues
              </a>
              <a href={repoLink('blob/main/CONTRIBUTING.md')} {...externalLinkProps()} className={buttonClasses('secondary')}>
                Contributing guide
              </a>
            </div>
          </div>

          <div className="flex flex-col overflow-hidden rounded-card border border-line bg-surface">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5 text-xs text-muted">
              <span>Quick start</span>
              <button
                type="button"
                onClick={copy}
                className="min-h-11 rounded-input border border-line bg-surface-2 px-3.5 py-1 text-xs font-medium text-text transition-colors duration-150 hover:border-highlight hover:text-highlight lg:min-h-8 lg:px-2.5"
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-text sm:whitespace-pre sm:text-sm">
              <code>{snippet}</code>
            </pre>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {LEVELS.map(({ level, label, hint }) => {
            const items = STARTER_ISSUES.filter((issue) => issue.level === level)
            return (
              <div key={level} className="flex flex-col gap-3 rounded-card border border-line bg-surface/95 p-5">
                <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <Badge tone={TONE[level]}>{label}</Badge>
                    <span className="text-xs text-muted">{hint}</span>
                  </div>
                  <span className="tabular text-xs text-muted">{items.length}</span>
                </div>
                <ul className="divide-y divide-line">
                  {items.map((issue) => (
                    <li key={issue.number} className="flex flex-col gap-1 py-3 first:pt-1 last:pb-0">
                      <div className="flex items-baseline gap-2">
                        <span className="tabular text-xs text-muted">{`#${issue.number}`}</span>
                        <span className="text-sm font-medium text-text">{issue.title}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-muted">{issue.doneWhen}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
