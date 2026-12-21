import { Suspense, useEffect, useRef, useState, type ReactNode } from 'react'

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
      {visible ? <Suspense fallback={placeholder}>{children}</Suspense> : placeholder}
    </section>
  )
}
