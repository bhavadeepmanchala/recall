import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { dataSource } from '../../data'
import { usePrefersReducedMotion } from '../../hooks/useMediaQuery'
import { cn } from '../../lib/cn'
import { buttonClasses, Logo } from '../ui'
import { LANDING_SECTIONS, scrollToSection, type SectionId } from './sections'

const LAST_SECTION = LANDING_SECTIONS[LANDING_SECTIONS.length - 1]?.id ?? null

function useActiveSection() {
  const [active, setActive] = useState<SectionId | null>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const id = entry.target.id
          if (id === 'top') setActive(null)
          else if (id === 'the-loop') setActive('the-curve')
          else if (id === 'proof') setActive('the-curve')
          else setActive(id as SectionId)
        }
      },
      { rootMargin: '-42% 0px -52% 0px' },
    )
    for (const id of ['top', 'the-loop', 'proof', ...LANDING_SECTIONS.map((s) => s.id)]) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    const onScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        setActive(LAST_SECTION)
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])
  return [active, setActive] as const
}

/**
 * Floating PillNav (React Bits pattern, written for Recall with GSAP):
 * Each anchor has a rising circular hover fill backed by GSAP, plus an
 * active section pill indicator.
 */
export function LandingNav() {
  const reducedMotion = usePrefersReducedMotion()
  const [active, setActive] = useActiveSection()
  const [menuOpen, setMenuOpen] = useState(false)
  const listRef = useRef<HTMLUListElement>(null)
  const menuRef = useRef<HTMLUListElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const circleRefs = useRef<(HTMLSpanElement | null)[]>([])
  const gsapRef = useRef<typeof import('gsap').gsap | null>(null)
  const [indicator, setIndicator] = useState<{ left: number; width: number } | null>(null)

  useEffect(() => {
    if (reducedMotion) return
    let activeLoad = true
    import('gsap')
      .then(({ gsap }) => {
        if (activeLoad) gsapRef.current = gsap
      })
      .catch(() => {})
    return () => {
      activeLoad = false
    }
  }, [reducedMotion])

  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    const update = () => {
      const el = active ? list.querySelector<HTMLElement>(`[data-section="${active}"]`)?.parentElement : null
      setIndicator(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(list)
    return () => observer.disconnect()
  }, [active])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node
      if (!menuRef.current?.contains(target) && !menuButtonRef.current?.contains(target)) setMenuOpen(false)
    }
    const wide = window.matchMedia('(min-width: 768px)')
    const onWide = () => {
      if (wide.matches) setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    wide.addEventListener('change', onWide)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
      wide.removeEventListener('change', onWide)
    }
  }, [menuOpen])

  const hoverPill = (index: number, enter: boolean) => {
    const circle = circleRefs.current[index]
    const gsap = gsapRef.current
    if (!circle || reducedMotion || !gsap) return
    gsap.to(circle, {
      scale: enter ? 1 : 0,
      y: enter ? '0%' : '55%',
      duration: enter ? 0.32 : 0.24,
      ease: enter ? 'power3.out' : 'power2.in',
      overwrite: true,
    })
  }

  const go = (id: SectionId) => {
    setActive(id)
    setMenuOpen(false)
    scrollToSection(id)
  }

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 pb-2 sm:px-8">
      <nav
        aria-label="Main"
        className="relative mx-auto flex min-h-14 max-w-landing items-center justify-between gap-3 rounded-pill border border-line bg-ink/85 px-3 py-1 backdrop-blur-md shadow-menu sm:px-4"
      >
        <button
          type="button"
          onClick={() => scrollToSection('top')}
          aria-label="Recall, back to top"
          className="flex min-h-11 items-center gap-2 rounded-pill px-2.5 py-1.5 font-title text-lg transition-colors duration-150 hover:text-highlight lg:min-h-10"
        >
          <Logo />
          Recall
        </button>

        <ul ref={listRef} className="relative hidden items-center rounded-pill border border-line-subtle bg-surface/80 p-1 md:flex">
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute top-1 bottom-1 rounded-pill bg-surface-elevated transition-[left,width,opacity] duration-300 ease-out',
              indicator ? 'opacity-100' : 'opacity-0',
            )}
            style={indicator ?? undefined}
          />
          {LANDING_SECTIONS.map(({ id, label }, index) => (
            <li key={id} className="relative">
              <button
                type="button"
                data-section={id}
                aria-current={active === id ? 'true' : undefined}
                onClick={() => go(id)}
                onPointerEnter={() => hoverPill(index, true)}
                onPointerLeave={() => hoverPill(index, false)}
                className={cn(
                  'group relative flex min-h-11 items-center overflow-hidden rounded-pill px-4 py-1.5 text-sm transition-colors duration-200 lg:min-h-8',
                  active === id ? 'font-medium text-highlight' : 'text-muted hover:text-highlight-ink',
                )}
              >
                <span
                  ref={(el) => {
                    circleRefs.current[index] = el
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 bottom-0 -z-0 size-24 -translate-x-1/2 translate-y-1/2 scale-0 rounded-pill bg-highlight"
                />
                <span className={cn('relative z-10', active === id && 'group-hover:text-highlight-ink')}>{label}</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <Link to={dataSource === 'supabase' ? '/signup' : '/today'} className={buttonClasses('primary', 'sm')}>
            Start revising
          </Link>
          <button
            ref={menuButtonRef}
            type="button"
            aria-expanded={menuOpen}
            aria-controls="landing-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((open) => !open)}
            className="grid size-11 place-items-center rounded-pill text-muted transition-colors duration-150 hover:bg-surface-2 hover:text-text md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {menuOpen ? <path d="M5 5l10 10M15 5L5 15" /> : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>

        {menuOpen && (
          <ul
            ref={menuRef}
            id="landing-menu"
            className="absolute inset-x-0 top-[calc(100%+8px)] flex flex-col gap-1 rounded-card border border-line bg-surface p-2 shadow-menu md:hidden"
          >
            {LANDING_SECTIONS.map(({ id, label }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => go(id)}
                  className="block w-full rounded-input px-3 py-3 text-left text-sm text-text hover:bg-surface-2"
                >
                  {label}
                </button>
              </li>
            ))}
          </ul>
        )}
      </nav>
    </header>
  )
}
