import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '../../lib/cn'
import type { SelectOption } from './Select'

export interface FilterPopoverProps {
  label: string
  value: string
  options: readonly SelectOption[]
  onChange: (value: string) => void
}

/**
 * Compact filter button + popover menu replacing wide native <select> blocks.
 * Clamps inside mobile/landscape viewports and closes on Escape, Tab, or outside tap.
 */
export function FilterPopover({ label, value, options, onChange }: FilterPopoverProps) {
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<{ alignRight: boolean; openUp: boolean; maxH: number }>({
    alignRight: false,
    openUp: false,
    maxH: 256,
  })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const listId = useId()

  const active = value !== 'all'
  const activeOption = options.find((o) => o.value === value)

  const close = (restoreFocus: boolean) => {
    setOpen(false)
    if (restoreFocus) buttonRef.current?.focus()
  }

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return
    const rect = buttonRef.current.getBoundingClientRect()
    const spaceBelow = window.innerHeight - rect.bottom - 16
    const spaceAbove = rect.top - 16
    const openUp = spaceBelow < 180 && spaceAbove > spaceBelow
    const availableY = Math.max(120, openUp ? spaceAbove : spaceBelow)
    setPlacement({
      alignRight: rect.left + 208 > window.innerWidth - 12 && rect.right > 208,
      openUp,
      maxH: Math.min(256, Math.floor(availableY)),
    })
  }, [open])

  useEffect(() => {
    if (!open) return
    const current = panelRef.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? panelRef.current?.querySelector<HTMLElement>('[role="menuitemradio"]')
    current?.focus()
    const onOutside = (event: Event) => {
      const target = event.target as Node | null
      if (!target) return
      if (!panelRef.current?.contains(target) && !buttonRef.current?.contains(target)) setOpen(false)
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('click', onOutside)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('click', onOutside)
    }
  }, [open])

  const onKeyDown = (event: KeyboardEvent) => {
    const items = [...(panelRef.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
    const index = items.indexOf(document.activeElement as HTMLElement)
    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    } else if (event.key === 'Tab') {
      close(false)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      items[(index + step + items.length) % items.length]?.focus()
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      items[event.key === 'Home' ? 0 : items.length - 1]?.focus()
    }
  }

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'inline-flex min-h-11 items-center gap-2 rounded-pill border px-3.5 text-sm transition-colors duration-150 lg:min-h-10',
          active
            ? 'border-highlight/60 bg-highlight-soft text-text'
            : 'border-line bg-surface text-muted hover:border-text hover:text-text',
        )}
      >
        <span>{label}</span>
        {active && activeOption && <span className="font-medium text-highlight">{activeOption.label}</span>}
        <svg aria-hidden="true" viewBox="0 0 16 16" className={cn('size-3.5 transition-transform duration-150', open && 'rotate-180')}>
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>

      {open && (
        <div
          ref={panelRef}
          id={listId}
          role="menu"
          aria-label={label}
          onKeyDown={onKeyDown}
          style={{ maxHeight: `${placement.maxH}px` }}
          className={cn(
            'absolute z-30 flex min-w-48 max-w-[calc(100vw-2rem)] flex-col overflow-y-auto rounded-card border border-line bg-surface p-1 shadow-menu',
            placement.openUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
            placement.alignRight ? 'right-0' : 'left-0',
          )}
        >
          {options.map((option) => {
            const selected = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                tabIndex={-1}
                onClick={() => {
                  onChange(option.value)
                  close(true)
                }}
                className={cn(
                  'flex min-h-11 items-center justify-between gap-2 rounded-input px-3 py-2 text-left text-sm transition-colors duration-150 hover:bg-surface-2 focus-visible:bg-surface-2 lg:min-h-9',
                  selected ? 'font-medium text-highlight' : 'text-text',
                )}
              >
                <span className="truncate">{option.label}</span>
                {selected && (
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5 shrink-0">
                    <path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
