import { splitMatches } from '../../lib/search'

/** Plain text with the parts that match the search marked. Without a search it is just the text. */
export function Highlight({ text, pattern }: { text: string; pattern: RegExp | null }) {
  if (!pattern) return text
  return splitMatches(text, pattern).map((part, index) =>
    index % 2 === 1 ? (
      <mark key={index} className="bg-highlight-soft text-text">
        {part}
      </mark>
    ) : (
      part
    ),
  )
}
