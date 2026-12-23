# Third-party components

List every borrowed component here: name, source, licence, where it's used. Versions are in `app/package.json`.

## Runtime libraries

| Component | Source | Licence | Used in |
|---|---|---|---|
| React, React DOM | npm `react`, `react-dom` | MIT | Whole app |
| React Router | npm `react-router` | MIT | Routing (`src/routes.tsx`) |
| Framer Motion | npm `framer-motion` | MIT | In-app motion, list transitions, and toasts only |
| GSAP (with ScrollTrigger) | npm `gsap` | GSAP Standard "no charge" licence ([terms](https://gsap.com/standard-license)). **Not covered by Recall's MIT licence** and not an OSI open-source licence. | Landing page only: PillNav hover fill, HeroCurve draw, Meridian metro curve scrub, and Mirador card stack, loaded lazily |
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

## Borrowed and adapted UI components

| Component | Recall file | Source | Licence |
|---|---|---|---|
| Floating PillNav with GSAP rising circle hover | `app/src/components/landing/LandingNav.tsx` | Adapted from PillNav ([React Bits](https://github.com/DavidHDev/react-bits)) | MIT + Commons Clause v1.0 ([LICENSE.md](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md)) — see notice below. **Not covered by Recall's MIT licence alone.** |
| Eased User Cursor contextual pill | `app/src/components/landing/UserCursor.tsx` | Adapted from User Cursor ([Originkit](https://originkit.dev)) | [Originkit licensing terms](https://www.originkit.dev/docs/licensing). **Remains under Originkit's terms, not Recall's MIT licence.** |
| 3D Coverflow Gallery for sheets | `app/src/components/landing/SheetsSection.tsx` | Adapted from Coverflow Gallery ([Originkit](https://originkit.dev)) | [Originkit licensing terms](https://www.originkit.dev/docs/licensing). **Remains under Originkit's terms, not Recall's MIT licence.** |
| Reactive Grid canvas | `app/src/components/landing/ReactiveGrid.tsx` | Adapted from Reactive Grid ([Originkit](https://originkit.dev)) | [Originkit licensing terms](https://www.originkit.dev/docs/licensing). **Remains under Originkit's terms, not Recall's MIT licence.** |
| Tidewell scripted Q&A chat | `app/src/components/landing/FaqFooterSection.tsx` | Adapted from Tidewell ([Instalanding](https://instalanding.ai)) | MIT License |
| Halftone dot-matrix cursor aura + click ripple | `app/src/components/landing/HeroHalftoneCanvas.tsx` | Halftone shader + Hero spotlight pattern | MIT (Recall) |
| Pinned Chapter 1 curve scrollytelling + ticker | `app/src/components/landing/CurveSection.tsx`, `Landing.tsx` | Scrollytelling rail + ticker pattern | MIT (Recall) |
| Pinned Chapter 2 Today card loop | `app/src/components/landing/LoopSection.tsx` | Pinned product simulation pattern | MIT (Recall) |

### React Bits notice (PillNav)

```text
MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, and distribute the Software as part of an application, website, or product, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TITLE, OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

---

The Commons Clause License Condition v1.0

The Software is provided to you by the Licensor under the License, as defined below, subject to the following condition.

Without limiting other conditions in the License, the grant of rights under the License will not include, and the License does not grant to you, the right to Sell the Software.

For purposes of the foregoing, “Sell” means practicing any or all of the rights granted to you under the License to provide to third parties, for a fee or other consideration (including without limitation fees for hosting or consulting/ support services related to the Software), a product or service whose value derives, entirely or substantially, from the functionality of the Software.

Any license notice or attribution required by the License must also include this Commons Clause License Condition notice.

Software: react-bits
License: MIT
Licensor: David Haz
```

### Originkit notice (User Cursor, Coverflow Gallery, Reactive Grid)

`UserCursor.tsx`, `SheetsSection.tsx` (Coverflow Gallery), and `ReactiveGrid.tsx` are adapted from [Originkit](https://originkit.dev) and remain under [Originkit's licensing terms](https://www.originkit.dev/docs/licensing), **not** Recall's MIT licence.

### Instalanding notice (Tidewell)

The scripted Q&A pattern adapted from Instalanding (`https://instalanding.ai`) is under the MIT License.

## Notes

- TypeScript is pinned to 6.0 because `typescript-eslint` does not support TypeScript 7 yet.
- Lenis smooth scroll was evaluated and removed in favour of native scroll + ScrollTrigger scrub so anchor scrolling and keyboard navigation stay immediate without scroll-jacking.
- No problem statements or editorials are included. Sample data has titles and links only.
