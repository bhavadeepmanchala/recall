import { useEffect, useState, type RefObject } from 'react'

/** True while the element is on screen. Without IntersectionObserver it reports true. */
export function useInView(ref: RefObject<Element | null>, rootMargin = '0px'): boolean {
  const supported = typeof IntersectionObserver !== 'undefined'
  const [inView, setInView] = useState(!supported)

  useEffect(() => {
    const element = ref.current
    if (!element || !supported) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? false), { rootMargin })
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref, rootMargin, supported])

  return inView
}
