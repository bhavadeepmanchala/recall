# Recall: UI design rules

These rules describe the UI as implemented in `app/src`. Match existing patterns and tokens when adding or editing components.

## Tokens and theming (`src/styles/tokens.css`, `src/styles/global.css`)
- Dark is the default theme (`:root`, `:root[data-theme='dark']`, `color-scheme: dark`). Users can switch between dark and light in `Settings` (`Appearance`); the choice persists in `localStorage` under `recall:theme` (`useTheme`).
- The landing page (`/`) always renders with `data-theme="dark"` without overwriting the saved preference. When navigating back into app or auth routes, `useThemeSync` in `src/routes.tsx` restores the saved theme. An inline script in `app/index.html` applies the theme before first paint and handles both clean URLs and the preview build's hash URLs (`#/...`).
- All colours live in `src/styles/tokens.css`:
  - **Dark (`:root`, `:root[data-theme='dark']`, `color-scheme: dark`):**
    - Surfaces: `--ink` (`#0f1324`), `--ink-elevated` (`#13182c`), `--surface` (`#171c33`), `--surface-2` (`#1f2542`), `--surface-elevated` (`#232a4b`), `--ink-backdrop` (`rgb(15 19 36 / 0.76)`).
    - Lines & text: `--line` (`#2c3358`), `--line-subtle` (`rgb(44 51 88 / 0.55)`), `--text` (`#eceaf4`), `--muted` (`#9a9cb8`).
    - Accent: `--highlight` (`#ffd54a`), `--highlight-ink` (`#1b1600`), `--highlight-soft` (`rgb(255 213 74 / 0.12)`), `--highlight-ring` (`rgb(255 213 74 / 0.42)`).
    - Status (badges, rating hovers, errors): `--easy` (`#5cd6b0`), `--medium` (`#ffb454`), `--hard` (`#ff7a90`), `--error` (`var(--hard)`).
    - Shadow: `--menu-shadow` (`0 12px 32px rgb(0 0 0 / 0.45)`).
  - **Light (`:root[data-theme='light']`, `color-scheme: light`):**
    - Surfaces: `--ink` (`#f6f7fb`), `--ink-elevated` (`#eef0f7`), `--surface` (`#ffffff`), `--surface-2` (`#e7eaf4`), `--surface-elevated` (`#dde2f0`), `--ink-backdrop` (`rgb(15 19 36 / 0.45)`).
    - Lines & text: `--line` (`#cfd5e6`), `--line-subtle` (`rgb(148 158 190 / 0.45)`), `--text` (`#15192d`), `--muted` (`#505675`).
    - Accent: `--highlight` (`#8a5800`), `--highlight-ink` (`#ffffff`), `--highlight-soft` (`rgb(138 88 0 / 0.1)`), `--highlight-ring` (`rgb(138 88 0 / 0.35)`).
    - Status (badges, rating hovers, errors): `--easy` (`#0b5f59`), `--medium` (`#854a08`), `--hard` (`#a90f36`), `--error` (`var(--hard)`).
    - Shadow: `--menu-shadow` (`0 12px 32px rgb(15 19 36 / 0.12)`).
- **Intentional hardcoded colour exceptions:**
  - `src/components/landing/HeroHalftoneCanvas.tsx` and `src/components/landing/ReactiveGrid.tsx` draw dark-theme yellow artwork directly on `<canvas>` (the landing page is always dark).
  - `app/public/favicon.svg` uses the brand dark background (`#0F1324`) and yellow curve (`#FFD54A`).
  - App SVGs (`BrandCurve`, `MiniCurve`, `Logo`, and the Dashboard chart) use CSS variables (`var(--...)` / `currentColor`) so they follow the active theme.
- Tailwind v4 `@theme inline` in `src/styles/global.css` resets default palettes, fonts, radii, text sizes, shadows, and container widths (`--*: initial`) so only token-backed utilities are available (`rounded-input` `6px`, `rounded-card` `12px`, `rounded-pill` `999px`, `max-w-landing`/`max-w-app` `1200px`, `max-w-prose` `62ch`).

## Typography
- **Display (`.font-title`):** `Bricolage Grotesque Variable` (Latin subset, `font-display: swap`, `letter-spacing: -0.025em`, `font-weight: 650`), loaded in `src/styles/global.css`.
- **Body & UI:** `Geist Variable` (Latin subset, `font-display: swap`), loaded in `src/styles/global.css`. Use `.tabular` (`font-variant-numeric: tabular-nums`) for counts, dates, intervals, and stats.
- **Monospace:** `Geist Mono Variable` (Latin subset, `font-display: swap`), loaded in `src/components/landing/landing.css` inside the lazy Landing chunk for the quick-start code block.
- **Text sizes:** `--text-xs` (`0.8125rem` desktop, `0.875rem` below `64rem`), `--text-sm` (`0.9375rem`), `--text-base` (`1rem`), `--text-lg` (`1.125rem`), `--text-xl` (`1.5rem`), `--text-2xl` (`2rem`), `--text-3xl` (`3rem`), `--text-hero` (`clamp(3rem, 7vw, 5.5rem)`).
- Use sentence case everywhere.

## Controls, accessibility, and shared UI (`src/components/ui/`)
- Global `:focus-visible` applies a `2px solid var(--highlight)` outline with `2px` offset.
- Interactive controls use at least a `44px` (`min-h-11`) touch target on mobile; `PasswordInput` uses a `min-h-11 min-w-11` `type="button"` eye/eye-off toggle (`aria-label="Show password"` / `"Hide password"`).
- Form fields (`Input`, `PasswordInput`, `Select`, `Textarea`) share `Field` and `fieldStyles.ts` (`controlClasses`, `describedBy`).
- Use inline SVGs (`aria-hidden="true"` when decorative) instead of external icon libraries.

## Layout and app screens
- **Shell (`src/components/layout/AppLayout.tsx`):** `max-w-app` (`1200px`) main area with a skip-to-content button, `PageHeader` (`border-b border-line`), `ToastProvider`, a sticky `240px` (`md:w-60`) left rail (`bg-ink-elevated`) on desktop, and a fixed 5-tab bottom bar (`bg-ink/95 backdrop-blur-md`, `min-h-14` tabs) on mobile. Shows live `Today` due count, streak, and `"Demo data"` (mock) or `"Cloud sync"` (Supabase) link.
- **Today (`src/pages/Today.tsx`, `ReviewCard.tsx`):** Two-column desktop layout (`minmax(0,1fr)` + `340px` session cockpit). `ReviewCard` shows platform/difficulty badges, overdue left border (`border-l-medium`), and a 4-segment interval rating bar (`Again`, `Hard`, `Good`, `Easy`) with live next-interval previews. Cleared state shows `MiniCurve` and next review countdown.
- **Problems (`src/pages/Problems.tsx`, `ProblemDialog.tsx`):** Inline search + `FilterPopover` toolbar above a sticky-header sortable table on desktop and stacked cards on mobile. Search matches titles, topics and notes; matches in titles and notes are marked with `--highlight-soft`, and matching notes show as a short snippet under the title. `ProblemDialog` includes a segmented `"How did it feel?"` control (`Struggled`, `Okay`, `Smooth`). `ReviewHistoryDialog` lists past reviews with inline edit and delete.
- **Sheets (`src/pages/Sheets.tsx`, `SheetDetail.tsx`):** Lists bundled sheets (plus upcoming contributor-needed sheets) with `ProgressBar` and difficulty badges; `SheetDetail` groups items by topic with topic-jump pills and one-tap add.
- **Dashboard (`src/pages/Dashboard.tsx`):** 4-cell hairline-divided KPI ledger, 14-day SVG bar chart with hover readout, topic strength bars, and weakest-topic links to `/problems`.
- **Login & Signup (`src/pages/Login.tsx`, `src/pages/Signup.tsx`):** `lg:grid-cols-2` split layout with `BrandCurve` panel on desktop and animated `Card` form using `Input` and `PasswordInput`.
- **Settings & 404 (`src/pages/Settings.tsx`, `src/pages/NotFound.tsx`):** Two-column hairline-divided `Settings` sections (Appearance theme toggle + Account + read-only Scheduling model); minimal `NotFound` page with `MiniCurve`.

## Landing page (`src/pages/Landing.tsx`)
- **Nav (`LandingNav.tsx`):** Floating PillNav (`The curve`, `Sheets`, `Extension`, `Contribute`, `Start revising`) with GSAP circular hover fill, `IntersectionObserver` active pill, and Escape-dismissible mobile menu.
- **Hero:** `"Solve it once. Keep it for good."` with `.recall-highlighter` swipe on `"for good."`, `HeroHalftoneCanvas` (or static dot-grid fallback), `HeroCurve` SVG driven by `lib/curve.ts`, `UserCursor` (`[data-cursor-label]` pill, hero only), and 5-item metadata strip.
- **Chapters 1 & 2 (`CurveSection.tsx`, `LoopSection.tsx`):** Mounted eagerly with `Landing.tsx` to avoid scroll-pin layout jumps. On desktop (`min-width: 1024px`, `min-height: 680px`, fine pointer, hover, no reduced motion), GSAP `ScrollTrigger` (`pin: true`, `scrub: 0.7`) drives narration beats and curve/card progress; otherwise renders a static stacked fallback.
- **Lazy sections (`LazySection.tsx`):** Below-the-fold sections load via `React.lazy` + `IntersectionObserver`:
  1. `ProofSection.tsx` — 5 facts from `src/data/proof.ts`.
  2. `SheetsSection.tsx` — 3D coverflow (`Blind 75` from `sheets/blind75.sample.json`, plus `NeetCode 150` and `Striver A2Z` contributor cards) with arrow-key and swipe support.
  3. `ExtensionSection.tsx` — summary + static extension popup preview + `"Not built yet"` badge linking to issues.
  4. `ContributeSection.tsx` — `ReactiveGrid` canvas + static grid backdrop, short pitch, GitHub issues & `CONTRIBUTING.md` links via `repoLink()`, `Geist Mono` quick-start block with Copy button, and Easy/Medium/Hard cards from `src/data/issues.ts`.
  5. `FaqFooterSection.tsx` — 7-question `aria-pressed` / `aria-live="polite"` Q&A panel and footer.

## Animation rules
- `App.tsx` wraps routes in `<MotionConfig reducedMotion="user">`. `src/styles/global.css` collapses CSS animations/transitions under `@media (prefers-reduced-motion: reduce)`.
- **App routes:** Framer Motion only (`180–200ms easeOut` route/indicator transitions, `whileTap` on rating buttons, toast transitions) and CSS `@keyframes` (`recall-dialog-in`). No GSAP or pointer-trail effects in app routes.
- **Landing page:** GSAP (`LandingNav`, `HeroCurve`, `CurveSection`, `LoopSection`) and `requestAnimationFrame` canvases (`HeroHalftoneCanvas`, `ReactiveGrid`, `UserCursor`) only run when reduced motion is off and pointer/viewport conditions match; canvases pause when offscreen or hidden and cap DPR at `2`.
