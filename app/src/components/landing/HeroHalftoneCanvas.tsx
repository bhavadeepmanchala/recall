import { useEffect, useRef, type RefObject } from 'react'

const SPACING = 20
const CURSOR_RADIUS = 230
const EASE = 0.11

/**
 * Hero-only soft halftone dot-matrix canvas with regional cursor aura:
 * Dots follow a subtle forgetting-curve ribbon density across the ink backdrop.
 * Moving the pointer smoothly shifts a soft radial glow and swells nearby dots
 * toward highlight yellow with eased inertia. Clicking fires a gentle radial
 * ripple across the dots (simulating a review). Pauses when offscreen, hidden,
 * or settled; DPR capped at 2.
 */
export function HeroHalftoneCanvas({ areaRef }: { areaRef: RefObject<HTMLElement | null> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const area = areaRef.current
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!area || !canvas || !ctx) return

    let width = 0
    let height = 0
    let dpr = 1
    let raf = 0
    let inView = true
    let tabVisible = !document.hidden
    let activeHover = false
    let placed = false
    const target = { x: 0, y: 0 }
    const current = { x: 0, y: 0 }
    let hoverStrength = 0
    let ripple: { x: number; y: number; bornAt: number } | null = null

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      width = area.clientWidth
      height = area.clientHeight
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      draw(performance.now())
    }

    const curveYNorm = (xNorm: number) => {
      // Sweeping sawtooth forgetting-curve ridge across the hero canvas
      const stops = [0.22, 0.36, 0.56, 0.8]
      let segStart = 0
      for (let i = 0; i < stops.length; i += 1) {
        const stop = stops[i] ?? 1
        if (xNorm <= stop) {
          const t = (xNorm - segStart) / (stop - segStart)
          return 0.28 + (1 - Math.exp(-t * (1.8 - i * 0.25))) * 0.44
        }
        segStart = stop
      }
      const tail = (xNorm - (stops[stops.length - 1] ?? 0.8)) / 0.2
      return 0.28 + (1 - Math.exp(-tail * 0.9)) * 0.32
    }

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const draw = (now: number) => {
      raf = 0
      ctx.clearRect(0, 0, width, height)
      if (!width || !height) return

      // Ease pointer position and hover strength
      current.x += (target.x - current.x) * EASE
      current.y += (target.y - current.y) * EASE
      const targetStrength = activeHover ? 1 : 0
      hoverStrength += (targetStrength - hoverStrength) * 0.09

      // Soft ambient regional spotlight under the eased cursor
      if (hoverStrength > 0.01) {
        const grad = ctx.createRadialGradient(current.x, current.y, 0, current.x, current.y, CURSOR_RADIUS * 1.15)
        grad.addColorStop(0, `rgba(255, 213, 74, ${(0.14 * hoverStrength).toFixed(3)})`)
        grad.addColorStop(0.45, `rgba(255, 213, 74, ${(0.05 * hoverStrength).toFixed(3)})`)
        grad.addColorStop(1, 'rgba(255, 213, 74, 0)')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, width, height)
      }

      // Ripple progress
      let rippleDist = -1
      let ripplePower = 0
      if (ripple) {
        const age = now - ripple.bornAt
        if (age > 900) {
          ripple = null
        } else {
          const t = age / 900
          rippleDist = t * 440
          ripplePower = (1 - t) * (1 - t)
        }
      }

      const cols = Math.ceil(width / SPACING)
      const rows = Math.ceil(height / SPACING)

      for (let col = 0; col <= cols; col += 1) {
        const x = col * SPACING + SPACING * 0.5
        const xNorm = x / Math.max(1, width)
        const ridgeY = curveYNorm(xNorm) * height

        for (let row = 0; row <= rows; row += 1) {
          const y = row * SPACING + SPACING * 0.5

          // Ambient halftone ribbon density along the forgetting curve
          const distToCurve = Math.abs(y - ridgeY)
          const curveAffinity = Math.max(0, 1 - distToCurve / (height * 0.42))
          const baseRadius = 0.85 + curveAffinity * curveAffinity * 1.45

          // Regional cursor impact: smooth quadratic falloff
          let cursorInfluence = 0
          if (hoverStrength > 0.01) {
            const d = Math.hypot(x - current.x, y - current.y)
            if (d < CURSOR_RADIUS) {
              const norm = 1 - d / CURSOR_RADIUS
              cursorInfluence = norm * norm * hoverStrength
            }
          }

          // Click review pulse wave
          let rippleInfluence = 0
          if (ripple && rippleDist >= 0) {
            const d = Math.hypot(x - ripple.x, y - ripple.y)
            const band = Math.max(0, 1 - Math.abs(d - rippleDist) / 70)
            rippleInfluence = band * ripplePower
          }

          const influence = Math.min(1, cursorInfluence + rippleInfluence * 0.85)
          const radius = baseRadius + influence * 2.8

          // Mix subtle slate-blue line color toward warm highlighter yellow
          const alpha = 0.16 + curveAffinity * 0.22 + influence * 0.62
          if (influence > 0.04) {
            const r = Math.round(62 + (255 - 62) * influence)
            const g = Math.round(70 + (213 - 70) * influence)
            const b = Math.round(112 + (74 - 112) * influence)
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(0.95, alpha).toFixed(3)})`
          } else {
            ctx.fillStyle = `rgba(68, 76, 120, ${alpha.toFixed(3)})`
          }

          ctx.beginPath()
          ctx.arc(x, y, radius, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      const settledCursor =
        Math.abs(target.x - current.x) < 0.4 &&
        Math.abs(target.y - current.y) < 0.4 &&
        Math.abs(targetStrength - hoverStrength) < 0.01

      if (inView && tabVisible && (!settledCursor || ripple !== null)) {
        raf = requestAnimationFrame(draw)
      }
    }

    const startLoop = () => {
      if (!raf && inView && tabVisible) {
        raf = requestAnimationFrame(draw)
      }
    }

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      const rect = area.getBoundingClientRect()
      target.x = event.clientX - rect.left
      target.y = event.clientY - rect.top
      if (!placed) {
        current.x = target.x
        current.y = target.y
        placed = true
      }
      activeHover = true
      startLoop()
    }

    const onLeave = () => {
      activeHover = false
      startLoop()
    }

    const onDown = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return
      const rect = area.getBoundingClientRect()
      ripple = { x: event.clientX - rect.left, y: event.clientY - rect.top, bornAt: performance.now() }
      startLoop()
    }

    const onVisibility = () => {
      tabVisible = !document.hidden
      if (!tabVisible) stopLoop()
      else startLoop()
    }

    let io: IntersectionObserver | undefined
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          inView = entries[0]?.isIntersecting ?? true
          if (!inView) stopLoop()
          else startLoop()
        },
        { threshold: 0.05 },
      )
      io.observe(area)
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : undefined
    ro?.observe(area)
    resize()

    area.addEventListener('pointermove', onMove, { passive: true })
    area.addEventListener('pointerleave', onLeave)
    area.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      stopLoop()
      io?.disconnect()
      ro?.disconnect()
      area.removeEventListener('pointermove', onMove)
      area.removeEventListener('pointerleave', onLeave)
      area.removeEventListener('pointerdown', onDown)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [areaRef])

  return <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 size-full" />
}
