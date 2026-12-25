# Recall: roadmap and starter issues

Labels: `easy` (a few hours, good first issue), `medium` (a day or two), `hard` (needs design thinking). Each issue says what "done" means.

## Easy
1. **Dark and light theme toggle** `easy`. Done when: a toggle in Settings swaps token values, choice persists, both themes pass contrast.
2. **Add the remaining 60 Blind 75 problems** `easy`. Done when: `sheets/blind75.sample.json` has all 75 items in the documented format and every link opens.
3. **Add NeetCode 150 as a sheet** `easy`. Done when: a valid sheet file exists with author credit and checked links.
4. **Export problems to CSV** `easy`. Done when: a button on Problems downloads a CSV with all fields.
5. **Import problems from CSV** `easy`. Done when: a file in the export format is validated and imported, with a clear error for bad rows.
6. **Keyboard shortcuts on Today** `easy`. Done when: keys 1 to 4 rate the focused card, with a visible hint and a test.
9. **Add a topic picker with suggestions** `easy`. Done when: the topic field suggests existing topics as you type.

## Medium
10. **Add Striver A2Z as a sheet** `medium`. Done when: the sheet file includes topic grouping and all links are checked.
11. **Streak calendar heatmap** `medium`. Done when: the dashboard shows the last 12 weeks of review activity, accessible and responsive.
12. **Daily review limit setting** `medium`. Done when: users can cap reviews per day and overflow rolls to the next day, with tests.
13. **Edit and delete review history** `medium`. Done when: a mistaken rating can be undone and the schedule recomputed correctly.
14. **Browser notification reminder** `medium`. Done when: an opt-in reminder fires when problems are due and the app is open.
15. **Search across notes** `medium`. Done when: the Problems search matches titles and notes with highlighting.
16. **E2E smoke tests with Playwright** `medium`. Done when: a CI job covers sign up in mock mode, add problem, rate problem.

## Hard
17. **Browser extension for LeetCode** `hard`. Done when: a Manifest V3 extension detects an accepted submission and adds the problem to the user's Recall account after confirmation. Needs a short design note first.
18. **Codeforces importer** `hard`. Done when: a user can connect a handle and import accepted submissions using the public API, without duplicates.
19. **Smarter scheduling (per-topic ease)** `hard`. Done when: the scheduler adapts to a user's recall rate per topic, with a written comparison against the baseline and tests.
20. **Offline support and sync** `hard`. Done when: the app works offline and syncs without losing reviews, with conflict handling documented.
21. **Email reminders** `hard`. Done when: a scheduled job emails users with due problems, respecting an opt-out.

## How the maintainer will triage
Issues are assigned in the order requested. One active issue per contributor at a time for easy and medium work.
