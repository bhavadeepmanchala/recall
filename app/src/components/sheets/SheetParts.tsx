import { useFollowedSheet } from '../../hooks/useFollowedSheet'
import type { Sheet } from '../../lib/sheets'
import { Button } from '../ui'
import { sheetDisplay } from './sheetDisplay'

export function SheetCredit({ sheet }: { sheet: Sheet }) {
  return (
    <p className="text-sm text-muted">
      Credit: {sheet.author}
      {sheet.sourceUrl && (
        <>
          {' · '}
          <a href={sheet.sourceUrl} target="_blank" rel="noreferrer" className="rounded-input underline underline-offset-4 hover:text-text">
            Original list
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </>
      )}
    </p>
  )
}

/**
 * Single follow toggle for a sheet. Preserves element identity so keyboard
 * focus stays on the button after toggling.
 */
export function FollowButton({ sheet }: { sheet: Sheet }) {
  const [followed, setFollowed] = useFollowedSheet()
  const following = followed === sheet.slug
  const { title } = sheetDisplay(sheet)
  return (
    <>
      <Button
        variant={following ? 'ghost' : 'secondary'}
        size="sm"
        aria-pressed={following}
        aria-label={following ? 'Stop following' : 'Follow sheet'}
        onClick={() => setFollowed(following ? null : sheet.slug)}
        className={following ? 'border border-highlight/50 bg-highlight-soft text-highlight' : undefined}
      >
        {following ? 'Following' : 'Follow sheet'}
      </Button>
      <span className="sr-only" aria-live="polite">
        {following ? `Following ${title}` : ''}
      </span>
    </>
  )
}
