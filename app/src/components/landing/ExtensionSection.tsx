import { externalLinkProps, repoLink } from '../../config'
import { Badge, DifficultyBadge, PlatformBadge } from '../ui'

export default function ExtensionSection() {
  const issueHref = repoLink('issues')

  return (
    <div className="py-20 sm:py-24">
      <div className="mx-auto grid max-w-landing items-center gap-10 px-4 sm:px-8 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
        <div className="flex flex-col items-start gap-4">
          <a
            href={issueHref}
            {...externalLinkProps()}
            className="rounded-input transition-opacity duration-150 hover:opacity-85"
          >
            <Badge tone="highlight">Not built yet</Badge>
          </a>
          <h2 id="extension-title" className="font-title text-2xl text-balance sm:text-3xl">
            A browser extension, kept simple
          </h2>
          <p className="max-w-prose text-muted">
            When an accepted submission lands on LeetCode, a small Manifest V3 popup will pre-fill the title, URL, and
            difficulty, ask how it felt, and hand it to your schedule. Nothing runs automatically without your tap. Until
            contributors build it, logging manually takes ten seconds.
          </p>
        </div>

        <aside aria-label="Static extension popup preview" className="mx-auto w-full max-w-sm rounded-card border border-line bg-surface p-5 lg:mr-0 lg:ml-auto">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <span className="font-title text-sm">Recall extension</span>
            <span className="text-xs text-muted">Static preview</span>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <span className="text-xs text-muted">Detected solve</span>
              <p className="font-medium text-text">Merge Intervals</p>
              <div className="flex flex-wrap gap-2">
                <PlatformBadge platform="leetcode" />
                <DifficultyBadge difficulty="medium" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted">How did it feel?</span>
              <div className="grid grid-cols-3 overflow-hidden rounded-input border border-line bg-surface-2 text-center text-xs">
                <span className="py-2 text-muted">Struggled</span>
                <span className="border-x border-line bg-highlight-soft py-2 font-medium text-highlight">Okay</span>
                <span className="py-2 text-muted">Smooth</span>
              </div>
            </div>
            <div className="mt-1 flex items-center justify-between border-t border-line pt-3 text-xs text-muted">
              <span className="tabular">First review in 2 days</span>
              <span className="rounded-pill bg-highlight px-3 py-1 font-medium text-highlight-ink">Add to Recall</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
