# Recall: roadmap and starter issues

Labels: `easy` (a few hours, good first issue), `medium` (a day or two), `hard` (needs design thinking). Each issue says what "done" means.

## Easy
1. **Dark and light theme toggle** `easy`. Done when: a toggle in Settings swaps token values, choice persists, both themes pass contrast.
2. **Add the remaining 60 Blind 75 problems** `easy`. Done when: `sheets/blind75.sample.json` has all 75 items in the documented format and every link opens.
3. **Add NeetCode 150 as a sheet** `easy`. Done when: a valid sheet file exists with author credit and checked links.
4. **Export problems to CSV** `easy`. Done when: a button on Problems downloads a CSV with all fields.
5. **Import problems from CSV** `easy`. Done when: a file in the export format is validated and imported, with a clear error for bad rows.
6. **Keyboard shortcuts on Today** `easy`. Done when: keys 1 to 4 rate the focused card, with a visible hint and a test.
7. **Add a topic picker with suggestions** `easy`. Done when: the topic field suggests existing topics as you type.

## Medium
8. **Add Striver A2Z as a sheet** `medium`. Done when: the sheet file includes topic grouping and all links are checked.
9. **Streak calendar heatmap** `medium`. Done when: the dashboard shows the last 12 weeks of review activity, accessible and responsive.
10. **Daily review limit setting** `medium`. Done when: users can cap reviews per day and overflow rolls to the next day, with tests.
11. **Edit and delete review history** `medium`. Done when: a mistaken rating can be undone and the schedule recomputed correctly.
12. **Browser notification reminder** `medium`. Done when: an opt-in reminder fires when problems are due and the app is open.
13. **Search across notes** `medium`. Done when: the Problems search matches titles and notes with highlighting.
14. **E2E smoke tests with Playwright** `medium`. Done when: a CI job covers sign up in mock mode, add problem, rate problem.
20. **Company and pattern tags with filters** `medium`. Done when: users can attach custom company and pattern tags to problems (user-added tags only, no scraped lists) and filter by them on Problems, with persistence in both repositories and tests.
23. **Installable PWA** `medium`. Done when: the app includes a web app manifest, icons, and installability checks passing in Chromium (offline support and reminders remain separate issues).
26. **Accessibility audit and fixes** `medium`. Done when: a keyboard, screen-reader, and contrast audit across Landing and all app routes is documented and all critical or serious issues are fixed with regression tests.
27. **Performance audit and fixes** `medium`. Done when: bundle size, Core Web Vitals, and list/table rendering bottlenecks are measured, documented, and improved with a before/after note.
28. **Repository API docs and importer guide** `medium`. Done when: `Repository` methods, error types, and a step-by-step guide for adding a new platform importer or sheet are documented in `docs/`.

## Hard
15. **Browser extension for LeetCode** `hard`. Done when: a Manifest V3 extension detects an accepted submission and adds the problem to the user's Recall account after confirmation. Needs a short design note first.
16. **Codeforces importer** `hard`. Done when: a user can connect a handle and import accepted submissions using the public API, without duplicates.
17. **Smarter scheduling (per-topic ease)** `hard`. Done when: the scheduler adapts to a user's recall rate per topic, with a written comparison against the baseline and tests.
18. **Offline support and sync** `hard`. Done when: the app works offline and syncs without losing reviews, with conflict handling documented.
19. **Email reminders** `hard`. Done when: a scheduled job emails users with due problems, respecting an opt-out.
21. **Daily plan from weakest topics, using bundled sheets** `hard`. Done when: Today or a planner view suggests a daily set of unlogged problems from bundled sheets weighted toward the user's weakest topics, with tests.
22. **Public read-only progress page** `hard`. Done when: an opt-in shareable URL displays read-only review stats and streak without exposing problem notes, emails, or private fields, backed by RLS tests.
24. **LeetCode history import** `hard`. Done when: a short design note is approved first, and users can import solved history from user-provided data without collecting or storing passwords, with duplicate handling and tests.
25. **Study groups with shared sheets and streak board** `hard`. Done when: users can create or join a group with a shared sheet and opt-in streak leaderboard, with Supabase schema, RLS policies verified by `verify:rls`, and tests.

## How the maintainer will triage
Issues are assigned in the order requested. One active issue per contributor at a time for easy and medium work.
