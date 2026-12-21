import { useEffect, useRef } from 'react'

const CELL = 36
const RADIUS = 210

/**
 * Reactive Grid (Originkit pattern, written for Recall):
 * Grid cells softly illuminate and corner dots swell near the pointer.
 * Pauses immediately when offscreen, hidden, or faded out; DPR capped at 2.
 */
export function ReactiveGrid() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const host = canvas?.parentElement
    const area = host?.closest('section') ?? host
    if (!canvas || !ctx || !host || !area) return

    let width = 0
    let height = 0
    let pointer: { x: number; y: number } | null = null
    let strength = 0
    let raf = 0
    let fading = false
    let inView = true
    let tabVisible = !document.hidden

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = host.clientWidth
      height = host.clientHeight
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      draw()
    }

    const draw = () => {
      ctx.clearRect(0, 0, width, height)
      if (!pointer || strength <= 0.01 || !inView || !tabVisible) return

      const startCol = Math.max(0, Math.floor((pointer.x - RADIUS) / CELL))
      const endCol = Math.ceil((pointer.x + RADIUS) / CELL)
      const startRow = Math.max(0, Math.floor((pointer.y - RADIUS) / CELL))
      const endRow = Math.ceil((pointer.y + RADIUS) / CELL)

      for (let col = startCol; col <= endCol; col += 1) {
        for (let row = startRow; row <= endRow; row += 1) {
          const cx = col * CELL + CELL / 2
          const cy = row * CELL + CELL / 2
          const falloff = 1 - Math.hypot(cx - pointer.x, cy - pointer.y) / RADIUS
          if (falloff <= 0) continue
          const alpha = falloff * falloff * strength

          ctx.fillStyle = `rgba(255, 213, 74, ${(alpha * 0.09).toFixed(3)})`
          ctx.fillRect(col * CELL + 1, row * CELL + 1, CELL - 2, CELL - 2)

          ctx.strokeStyle = `rgba(255, 213, 74, ${(alpha * 0.45).toFixed(3)})`
          ctx.lineWidth = 1
          ctx.strokeRect(col * CELL + 0.5, row * CELL + 0.5, CELL - 1, CELL - 1)

          ctx.fillStyle = `rgba(255, 213, 74, ${(alpha * 0.75).toFixed(3)})`
          ctx.beginPath()
          ctx.arc(col * CELL, row * CELL, 1 + alpha * 2.1, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    const schedule = () => {
      if (!raf && inView && tabVisible) {
        raf = requestAnimationFrame(() => {
          raf = 0
          draw()
        })
      }
    }

    const fadeOut = () => {
      raf = 0
      strength = Math.max(0, strength - 0.07)
      draw()
      if (fading && strength > 0 && inView && tabVisible) {
        raf = requestAnimationFrame(fadeOut)
      } else {
        fading = false
      }
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      fading = false
      const rect = host.getBoundingClientRect()
      pointer = { x: event.clientX - rect.left, y: event.clientY - rect.top }
      strength = 1
      schedule()
    }

    const onLeave = () => {
      fading = true
      stopLoop()
      if (inView && tabVisible) raf = requestAnimationFrame(fadeOut)
    }

    const onVisibility = () => {
      tabVisible = !document.hidden
      if (!tabVisible) stopLoop()
    }

    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true
          if (!inView) stopLoop()
        },
        { threshold: 0.05 },
      )
      io.observe(area)
    }

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : undefined
    observer?.observe(host)
    resize()

    area.addEventListener('pointermove', onMove, { passive: true })
    area.addEventListener('pointerleave', onLeave)
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stopLoop()
      io?.disconnect()
      observer?.disconnect()
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
}
