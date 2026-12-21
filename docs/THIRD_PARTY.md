# Third-party components

List every borrowed component here: name, source, licence, where it's used. Versions are in `app/package.json`.

## Runtime libraries

| Component | Source | Licence | Used in |
|---|---|---|---|
| React, React DOM | npm `react`, `react-dom` | MIT | Whole app |
| React Router | npm `react-router` | MIT | Routing (`src/routes.tsx`) |
| Framer Motion | npm `framer-motion` | MIT | In-app motion, list transitions, and toasts only |
| GSAP (with ScrollTrigger) | npm `gsap` | GSAP Standard "no charge" licence ([terms](https://gsap.com/standard-license)). Free to use, but not an OSI open-source licence. | Landing page only: PillNav hover fill, HeroCurve draw, Meridian metro curve scrub, and Mirador card stack, loaded lazily |
| Supabase JS | npm `@supabase/supabase-js` | MIT | `SupabaseRepository` |
| Bricolage Grotesque (variable) | npm `@fontsource-variable/bricolage-grotesque` | SIL Open Font License 1.1 | Display font: page titles, landing headlines (Latin subset, `font-display: swap`, preloaded) |
| Geist (variable) | npm `@fontsource-variable/geist` | SIL Open Font License 1.1 | Body and UI font (Latin subset, `font-display: swap`) |
| Geist Mono (variable) | npm `@fontsource-variable/geist-mono` | SIL Open Font License 1.1 | Landing quick-start code block only (`src/components/landing/ContributeSection.tsx`, Latin subset, `font-display: swap`) |

## Build and test tools

| Component | Licence |
|---|---|
| Vite, `@vitejs/plugin-react` | MIT |
| Tailwind CSS, `@tailwindcss/vite` | MIT |
| TypeScript | Apache-2.0 |
| Vitest, jsdom | MIT |
| Testing Library (`react`, `jest-dom`, `user-event`) | MIT |
| ESLint, `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals` | MIT |

## Borrowed UI components

None dropped in verbatim; Recall implements lightweight, MIT-licensed in-house versions of these interactive patterns for its landing page:

| Pattern | Recall file | Inspired by |
|---|---|---|
| Floating PillNav with GSAP rising circle hover | `app/src/components/landing/LandingNav.tsx` | PillNav (React Bits) |
| Halftone dot-matrix cursor aura + click ripple | `app/src/components/landing/HeroHalftoneCanvas.tsx` | Halftone shader + Hero spotlight |
| Eased User Cursor contextual pill | `app/src/components/landing/UserCursor.tsx` | User Cursor (Originkit) |
| Pinned Chapter 1 curve scrollytelling + ticker | `app/src/components/landing/CurveSection.tsx`, `Landing.tsx` | Scrollytelling rail + ticker |
| Pinned Chapter 2 Today card loop | `app/src/components/landing/LoopSection.tsx` | Pinned product simulation |
| 3D Coverflow Gallery for sheets | `app/src/components/landing/SheetsSection.tsx` | Coverflow Gallery (Originkit) |
| Reactive Grid canvas | `app/src/components/landing/ReactiveGrid.tsx` | Reactive Grid (Originkit) |
| Tidewell scripted Q&A chat | `app/src/components/landing/FaqFooterSection.tsx` | Tidewell (Instalanding) |

## Notes

- TypeScript is pinned to 6.0 because `typescript-eslint` does not support TypeScript 7 yet.
- Lenis smooth scroll was evaluated and removed in favour of native scroll + ScrollTrigger scrub so anchor scrolling and keyboard navigation stay immediate without scroll-jacking.
- No problem statements or editorials are included. Sample data has titles and links only.
