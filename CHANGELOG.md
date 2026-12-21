# Changelog

## Final UI pass (after phase 4)

Landing page polish and a better first impression of the app. Phases 5 and 6 are not started.

- Hero: two columns on desktop (copy left, forgetting curve right) sized to fit above the fold, stacked on mobile. Static backdrop: a faint highlight glow near the curve over the dot grid. A soft spotlight follows the pointer inside the hero only; it isn't rendered on touch devices or under reduced motion.
- Forgetting curve: a percent-remembered axis (100%, 50%, 0%) with faint gridlines, "Review 1" to "Review 4" labels with their days, a shaded area for what you forget without review (between the two lines), a tooltip on each review dot on hover, focus or tap, a legend, and a caption about the growing gaps. Narrow screens drop the minor labels.
- How it works: on desktop the section pins while you scroll and steps 1 to 3 take turns (form filling in, a rating pressed, the empty state). It pins only on screens at least 1024px wide and 720px tall with a mouse; elsewhere, and under reduced motion, the steps are stacked, each with its own static card. Replaces the old looping Today card demo.
- Sheets: removed the ruled-line background that drew lines through the front card's text. Cards now show the full list size, the starter file's count, difficulty split, a 0% progress example, three titles and topics, all read from the sheet file. NeetCode 150 and Striver A2Z say "Coming soon" because they have no sheet file yet.
- Mock data: one overdue and three due today, so Today opens with real cards; the dashboard shows a 4-day streak and this week's reviews. Seed intervals now match what the scheduler would have produced.
- Blind 75 sample now credits the list to Yangshun Tay and is named "starter file, 15 of 75".
- GitHub links read `VITE_REPO_URL`; without it they point to `#` and the dev server logs a warning.
- UI_DESIGN.md: allows the hero spotlight, scroll storytelling in How it works, and a smaller hero headline beside the curve on desktop.

Not touched on purpose: `scheduler.ts`, `stats.ts`, the repository interface and `supabase/schema.sql`. Known schema gap for phase 5: the `review_logs` insert policy doesn't check that the problem belongs to the user.

## Phases 1 to 4

Foundation and design system, landing page, Today and Problems on mock data, sheets and the dashboard.
