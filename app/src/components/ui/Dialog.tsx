import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { cn } from '../../lib/cn'

export interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children?: ReactNode
  /** Buttons shown at the bottom, usually Cancel and the main action. */
  footer?: ReactNode
  className?: string
}

/**
 * A modal built on the native <dialog> element, which traps focus, closes
 * on Escape and returns focus to the opener for us.
 */
export function Dialog({ open, onClose, title, description, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const descriptionId = useId()
  const [visualHeight, setVisualHeight] = useState<number | null>(null)
  // Close on a backdrop click only when the press also started there, so a text
  // selection dragged out of a field doesn't close the dialog and lose the form.
  const pressStartedOnBackdrop = useRef(false)

  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.visualViewport) return
    const vv = window.visualViewport
    const sync = () => setVisualHeight(vv.height)
    sync()
    vv.addEventListener('resize', sync)
    return () => vv.removeEventListener('resize', sync)
  }, [open])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
      const preferred =
        dialog.querySelector<HTMLElement>('[autofocus]') ??
        dialog.querySelector<HTMLElement>('input:not([type="hidden"]), textarea, select')
      preferred?.focus()
    } else if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close()
      else dialog.removeAttribute('open')
    }
  }, [open])

  // A dialog unmounted while open must still close, so the browser returns focus to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current
    return () => {
      if (dialog?.open && typeof dialog.close === 'function') dialog.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // Keep React in charge of the open state.
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => {
        pressStartedOnBackdrop.current = event.target === ref.current
      }}
      onClick={(event) => {
        if (event.target === ref.current && pressStartedOnBackdrop.current) onClose()
        pressStartedOnBackdrop.current = false
      }}
      style={visualHeight ? ({ '--vvh': `${visualHeight}px` } as CSSProperties) : undefined}
      className={cn(
        'recall-dialog m-auto max-h-[calc(var(--vvh,100dvh)-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-card border border-line bg-surface p-0 text-text shadow-menu',
        className,
      )}
    >
      {open && (
        <div className="flex max-h-[calc(var(--vvh,100dvh)-2rem)] flex-col overflow-hidden">
          <header className="flex shrink-0 items-start justify-between gap-4 px-5 pt-4 sm:px-6 sm:pt-5">
            <div className="flex flex-col gap-0.5">
              <h2 id={titleId} className="font-title text-xl">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="text-sm text-muted">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-input text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-text lg:size-10"
            >
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          {children && <div className="min-h-0 flex-1 overflow-y-auto px-5 py-3.5 sm:px-6">{children}</div>}
          {footer && (
            <footer className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-line bg-surface px-5 py-3.5 sm:px-6">{footer}</footer>
          )}
        </div>
      )}
    </dialog>
  )
}
