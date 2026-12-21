export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  if (error) return `${id}-error`
  if (hint) return `${id}-hint`
  return undefined
}

export const controlClasses =
  'min-h-11 w-full rounded-input border bg-surface-2 px-3 text-base lg:text-sm text-text placeholder:text-muted ' +
  'transition-colors duration-150 ease-out hover:border-text focus-visible:border-highlight ' +
  'disabled:opacity-50'
