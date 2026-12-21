import { lazy, useRef } from 'react'
import { Link } from 'react-router'
import { CurveSection } from '../components/landing/CurveSection'
import { HeroCurve } from '../components/landing/HeroCurve'
import { HeroHalftoneCanvas } from '../components/landing/HeroHalftoneCanvas'
import { LandingNav } from '../components/landing/LandingNav'
import { LazySection } from '../components/landing/LazySection'
import { LoopSection } from '../components/landing/LoopSection'
import { scrollToSection } from '../components/landing/sections'
import { UserCursor } from '../components/landing/UserCursor'
import { buttonClasses } from '../components/ui'
import { externalLinkProps, REPO_URL } from '../config'
import { dataSource } from '../data'
import { useMediaQuery, usePrefersReducedMotion } from '../hooks/useMediaQuery'

const ProofSection = lazy(() => import('../components/landing/ProofSection'))
const SheetsSection = lazy(() => import('../components/landing/SheetsSection'))
const ExtensionSection = lazy(() => import('../components/landing/ExtensionSection'))
const ContributeSection = lazy(() => import('../components/landing/ContributeSection'))
const FaqFooterSection = lazy(() => import('../components/landing/FaqFooterSection'))

const GITHUB_ICON =
  'M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.1-1.47-1.1-1.47-.9-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.08.63-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z'

function GitHubIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d={GITHUB_ICON} />
    </svg>
  )
}

const TICKER_ITEMS = [
  'SM-2-style scheduler',
  '6 coding platforms',
  'Local-date exact',
  'Runs in browser demo mode',
  'MIT open source',
] as const

export default function Landing() {
  const reducedMotion = usePrefersReducedMotion()
  const finePointer = useMediaQuery('(pointer: fine)')
  const coarsePointer = useMediaQuery('(pointer: coarse)')
  const heroRef = useRef<HTMLElement>(null)
  const allowPointerEffects = !reducedMotion && finePointer && !coarsePointer

  return (
    <div className="min-h-dvh overflow-x-clip bg-ink text-text">
      <title>Recall · Spaced revision for DSA problems</title>
      <button
        type="button"
        onClick={() => scrollToSection('top')}
        className="sr-only z-50 rounded-input bg-highlight px-4 py-2 text-highlight-ink focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </button>
      <LandingNav />
      {allowPointerEffects && <UserCursor />}

      <main>
        {/* 1. Hero with Halftone dot-matrix cursor field + unboxed curve */}
        <section
          ref={heroRef}
          id="top"
          tabIndex={-1}
          aria-labelledby="hero-title"
          className="relative isolate scroll-mt-20 overflow-hidden outline-none"
        >
          {allowPointerEffects ? (
            <HeroHalftoneCanvas areaRef={heroRef} />
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 opacity-45"
              style={{
                backgroundImage: 'radial-gradient(var(--line) 1.1px, transparent 1.6px)',
                backgroundSize: '20px 20px',
                maskImage: 'radial-gradient(ellipse 80% 70% at 50% 45%, black 20%, transparent 80%)',
              }}
            />
          )}

          <div className="relative z-10 mx-auto grid max-w-landing items-center gap-12 px-4 pt-10 pb-14 sm:px-8 sm:pt-14 sm:pb-16 lg:min-h-[calc(100dvh-8.5rem)] lg:grid-cols-12 lg:gap-10 lg:py-10">
            <div className="flex min-w-0 flex-col items-start gap-6 lg:col-span-6">
              <h1 id="hero-title" className="font-title text-hero leading-[0.98] text-balance">
                <span className="block">Solve it once.</span>{' '}
                <span className="block">
                  Keep it <span className="recall-highlighter">for good.</span>
                </span>
              </h1>
              <p className="max-w-prose text-lg text-muted">
                Recall schedules your DSA revision across every platform, so the approach you cracked in week one is
                still yours in week eight.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link to={dataSource === 'supabase' ? '/signup' : '/today'} className={buttonClasses('primary')}>
                  Start revising
                </Link>
                <a href={REPO_URL} {...externalLinkProps()} className={buttonClasses('secondary')}>
                  <GitHubIcon />
                  View on GitHub
                </a>
              </div>
            </div>

            <div className="min-w-0 rounded-card p-2 lg:col-span-6" data-cursor-label="Inspect review nodes">
              <HeroCurve />
            </div>
          </div>

          <div className="relative z-10 border-t border-line bg-ink/85 backdrop-blur-sm">
            <ul className="mx-auto flex max-w-landing flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-xs text-muted sm:px-8">
              {TICKER_ITEMS.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span aria-hidden="true" className="size-1.5 rounded-pill bg-highlight" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Chapter 1 & Chapter 2 mount with Landing so ScrollTrigger pins align without layout jumps */}
        <CurveSection />
        <LoopSection />

        {/* Below-the-story sections load lazily */}
        <LazySection id="proof" ariaLabel="Measured project facts" minHeight="14rem">
          <ProofSection />
        </LazySection>

        <LazySection id="sheets" labelledBy="sheets-title" minHeight="34rem">
          <SheetsSection />
        </LazySection>

        <LazySection id="extension" labelledBy="extension-title" minHeight="24rem">
          <ExtensionSection />
        </LazySection>

        <LazySection id="contribute" labelledBy="contribute-title" minHeight="36rem">
          <ContributeSection />
        </LazySection>

        <LazySection id="faq" labelledBy="faq-title" minHeight="32rem">
          <FaqFooterSection />
        </LazySection>
      </main>
    </div>
  )
}
