import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from '../ui'

class SectionErrorBoundary extends Component<{ minHeight: string; children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{ minHeight: this.props.minHeight }}
          className="mx-auto flex max-w-landing items-center justify-center px-4 py-12 sm:px-8"
        >
          <div role="alert" className="flex max-w-md flex-col items-start gap-4 rounded-card border border-line bg-surface p-6">
            <p className="text-sm text-muted">
              This section couldn’t load. Reload to get the latest version.
            </p>
            <Button type="button" variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Reload
            </Button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

/**
 * Renders the semantic `<section id=...>` shell immediately so anchor navigation
 * and reserved height (CLS ~ 0) work before the inner lazy chunk loads.
 */
export function LazySection({
  id,
  labelledBy,
  ariaLabel,
  minHeight,
  className,
  children,
}: {
  id: string
  labelledBy?: string
  ariaLabel?: string
  minHeight: string
  className?: string
  children: ReactNode
}) {
  const hostRef = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined')

  useEffect(() => {
    if (visible) return
    const node = hostRef.current
    if (!node || typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '400px 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [visible])

  const placeholder = <div style={{ minHeight }} aria-hidden="true" />

  return (
    <section
      ref={hostRef}
      id={id}
      tabIndex={-1}
      aria-labelledby={labelledBy}
      aria-label={ariaLabel}
      style={{ minHeight }}
      className={className ?? 'scroll-mt-16 border-t border-line outline-none'}
    >
      {visible ? (
        <SectionErrorBoundary minHeight={minHeight}>
          <Suspense fallback={placeholder}>{children}</Suspense>
        </SectionErrorBoundary>
      ) : (
        placeholder
      )}
    </section>
  )
}
