import { useEffect, useRef, useState } from 'react'

/**
 * User Cursor (Originkit pattern, written for Recall):
 * A floating label pill that smoothly trails the pointer inside elements marked
 * with `[data-cursor-label]` on the landing page, without hiding the native cursor.
 */
export function UserCursor() {
  const pillRef = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<string | null>(null)

  useEffect(() => {
    const pill = pillRef.current
    if (!pill) return

    let raf = 0
    let visible = false
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }

    const tick = () => {
      raf = 0
      current.x += (target.x - current.x) * 0.18
      current.y += (target.y - current.y) * 0.18
      pill.style.transform = `translate3d(${(current.x + 16).toFixed(1)}px, ${(current.y + 18).toFixed(1)}px, 0)`
      const settled = Math.abs(target.x - current.x) < 0.3 && Math.abs(target.y - current.y) < 0.3
      if (visible && !settled) raf = requestAnimationFrame(tick)
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      const el = (event.target as Element | null)?.closest?.('[data-cursor-label]')
      const next = el?.getAttribute('data-cursor-label') ?? null
      setLabel(next)
      if (!next) {
        visible = false
        return
      }
      target.x = event.clientX
      target.y = event.clientY
      if (!visible) {
        current.x = target.x
        current.y = target.y
        visible = true
      }
      if (!raf) raf = requestAnimationFrame(tick)
    }

    const onLeave = () => {
      visible = false
      setLabel(null)
    }

    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('mouseleave', onLeave)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('mouseleave', onLeave)
    }
  }, [])

  return (
    <div
      ref={pillRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-50 rounded-pill border border-highlight/50 bg-ink/90 px-2.5 py-1 text-xs font-medium text-highlight shadow-menu backdrop-blur-sm transition-opacity duration-150"
      style={{ opacity: label ? 1 : 0 }}
    >
      {label ?? ''}
    </div>
  )
}
