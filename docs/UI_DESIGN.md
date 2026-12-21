# Recall: UI design rules (strict)

These rules are binding. If something isn't covered, choose the option that is quieter and more consistent with what already exists.

## Concept
Recall is about memory. The one memorable thing is the **forgetting curve**: a line that decays over time and jumps back up each time you review. The landing page brings that curve to life through scroll-driven storytelling, while the app stays dense, precise, and quiet.

Feel: a late-night study desk. Ink-blue dark background, highlighter-yellow accent (`#FFD54A`), hairline borders, big confident type, and tabular numerals.

## Colour tokens (define in `src/styles/tokens.css`, dark is default)

| Token | Hex / Value | Use |
|---|---|---|
| `--ink` | `#0F1324` | page background |
| `--ink-elevated` | `#13182C` | sticky table headers, auth brand panel |
| `--surface` | `#171C33` | cards, panels |
| `--surface-2` | `#1F2542` | hover, raised, inputs |
| `--surface-elevated` | `#232A4B` | active segment hover |
| `--line` | `#2C3358` | hairline borders, dividers |
| `--line-subtle` | `rgb(44 51 88 / 0.55)` | faint chart rules |
| `--text` | `#ECEAF4` | primary text |
| `--muted` | `#9A9CB8` | secondary text |
| `--highlight` | `#FFD54A` | primary buttons, active nav, the curve |
| `--highlight-ink` | `#1B1600` | text on highlight |
| `--highlight-soft` | `rgb(255 213 74 / 0.12)` | selected filter/segment tint |
| `--highlight-ring` | `rgb(255 213 74 / 0.42)` | highlight focus/outline ring |
| `--ink-backdrop` | `rgb(15 19 36 / 0.76)` | modal dialog backdrop |

Status colours (badges and subtle hover tints only): easy `#5CD6B0`, medium `#FFB454`, hard `#FF7A90`. Errors reuse hard. Contrast meets WCAG AA.

## Typography
- Display: **Bricolage Grotesque** (variable, Latin subset, `font-display: swap`, preloaded).
- Body and UI: **Geist** (variable, Latin subset, `font-display: swap`, `tabular-nums` for numbers).
- Monospace: **Geist Mono** (variable, Latin subset, `font-display: swap`), used strictly for the landing quick-start code block.
- Sentence case everywhere. No emoji, no all-caps labels, no arrows appended to button text.

## Landing page (`src/pages/Landing.tsx`, lazy chunk)
Floating **PillNav** with GSAP rising circular hover fill (`The curve`, `Sheets`, `Extension`, `Contribute`, `Start revising`). Below-the-fold sections load via `React.lazy` + `IntersectionObserver` with reserved heights.

Sections in order:
1. **Hero:** `"Solve it once. Keep it for good."` with generous vertical-padded `.recall-highlighter` swipe on `"for good."`, unboxed `HeroCurve` SVG driven by the shared `scheduler.ts` curve (`Day 2, 7, 20, 53`), soft Halftone dot-matrix cursor field (`HeroHalftoneCanvas`), and metadata strip with `"SM-2-style scheduler"`.
2. **Chapter 1 — The curve decays (`CurveSection`):** Pinned ~300vh (`pin: true`, `scrub: 0.7`) chapter with continuous yellow progress rail, single active narration beat cross-fading on the left (`Day 0` → `Day 2` → `Day 7` → `Day 20` → `Day 53` computed from `lib/scheduler.ts`), and fixed telemetry chart on the right (`Day`, `Reviews`, `Recall`, `Next gap`, labelled `"Illustrative model, not your data."`).
3. **Chapter 2 — The loop (`LoopSection`):** Pinned ~250vh (`pin: true`, `scrub: 0.7`) chapter playing one `Two Sum` Today card through entry → 4-button interval preview → `Good` press highlight → clean collapse → `"Reviewed 1 of 1. Next review in 5 days."`.
4. **Proof strip (`ProofSection`):** Centralized in `src/data/proof.ts` with real counts only (Vitest passing tests, 6 platforms, 1 starter sheet, 19 open issues in `docs/ISSUES.md`, MIT licence, 0 accounts needed in demo mode).
5. **Sheets (`SheetsSection`):** 3D Coverflow Gallery with Blind 75 (`15 of 75 problems in this file`), `"Click side cards or drag"` caption below controls, plus NeetCode 150 and Striver A2Z `"Needs a contributor"` cards.
6. **Extension (`ExtensionSection`):** Calm summary with balanced heading wrapping, flush right-aligned static popup preview, `"Not built yet"` badge linking to issues.
7. **Contribute (`ContributeSection`):** Reactive Grid canvas backdrop, Geist Mono quick-start block (`cd recall/app`) with Copy button, and Easy / Medium / Hard grouped issues from `src/data/issues.ts`.
8. **FAQ and footer (`FaqFooterSection`):** Tidewell scripted Q&A chat using `<button aria-pressed>` controls and `aria-live="polite"` answer panel across 7 honest questions + plain footer.

## App screens
Motion is Framer Motion only (`150–250ms easeOut`, `<MotionConfig reducedMotion="user">`). No GSAP or pointer-trail code inside app routes.
- **Shell:** `1200px` max width, elevated `240px` left rail on desktop (`bg-ink-elevated`) and 5-tab bar on mobile with sliding `layoutId` active indicator, live due-count badge, streak, `"Demo data"` reset pill (mock mode) or `"Cloud sync"` link (Supabase mode), and 180ms `easeOut` route transitions.
- **Today:** Two columns on desktop: active-card emphasized `ReviewCard` queue (amber overdue left accent, reps + ease readout, `whileTap` 4-segment interval rating bar) + sticky elevated Session cockpit (`0 of N reviewed` animated progress bar, hairline-divided metrics with overdue count, `MiniCurve`). Cleared state shows `MiniCurve` + `"All caught up. Next review in N days."`.
- **Problems:** Borderless inline search + `FilterPopover` toolbar above a sticky-header sortable table (`Problem`, `Platform`, `Topic`, `Difficulty`, `Next review`, `Reps`, `Actions`), stacked mobile cards, segmented `"How did it feel?"` control with live first-review preview.
- **Sheets:** Clean rows (`Blind 75` title + `Starter file, 15 of 75` badge + difficulty split badges), sticky `SheetDetail` progress header with topic-jump pills, and topic-grouped problem rows.
- **Dashboard:** Unified 4-cell hairline-divided KPI ledger, 14-day plain SVG bar chart with interactive bar hover readout, hairline-divided topic strength bars, and weakest topics linking into `/problems?topic=...`.
- **Login & Signup:** Split desktop layout with static `BrandCurve` panel on the left, animated card on mobile/desktop.
- **Settings, 404, skeletons & toasts:** Full-width 2-column hairline-divided Settings ledger (`Account` with `"Reset demo data"` in mock mode, read-only `Scheduling model`), matching `NotFound`, skeleton loading blocks, and Framer Motion toasts.
