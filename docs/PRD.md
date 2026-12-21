# Recall: product requirements

## Problem
People solve a DSA problem once and forget the approach within weeks. Existing trackers are spreadsheets or single-platform tools. Recall is one place that schedules revision across every platform.

## Users
Students and job seekers preparing for coding interviews and contests who solve problems on more than one platform.

## First release (v1) scope

Must have:
1. Sign up, log in, log out (email and password via Supabase Auth).
2. Log a problem: title, link, platform, topic, difficulty, optional notes, and how the solve felt (Struggled / Okay / Smooth).
3. Automatic scheduling with the rules below.
4. Today page: the problems due today (and overdue), with a one-tap Again / Hard / Good / Easy rating.
5. Problems page: list with search and filters (platform, topic, difficulty, due state), edit and delete.
6. Sheets page: browse sheets from `/sheets/*.json`, follow one, see progress, add a sheet item to your problems with one tap.
7. Dashboard: current streak, reviews this week, due this week, problems by topic, weakest topics (lowest share of Good/Easy ratings in the last 30 days).
8. Landing page that explains the product and links to the GitHub repo.
9. A mock data mode so anyone can run the app with no account.

Out of scope for v1 (planned, tracked as issues): browser extension, platform importers, email reminders, shared study groups, mobile app, payments.

## Scheduling rules (spaced repetition, simple SM-2 variant)

State per problem: `reps`, `interval_days`, `ease` (starts at 2.5, never below 1.3).

When a problem is first logged (`initialSchedule`):
- Struggled: first review in 1 day, ease 2.3
- Okay: first review in 2 days, ease 2.5
- Smooth: first review in 4 days, ease 2.6

When reviewed with a rating (`applyReview`):
- Again (1): reps = 0, interval = 1, ease = max(1.3, ease - 0.20)
- Hard (2): interval = max(1, round(interval * 1.2)), ease = max(1.3, ease - 0.15), reps + 1
- Good (3): interval = round(interval * ease), reps + 1
- Easy (4): interval = round(interval * ease * 1.3), ease = ease + 0.15, reps + 1

`due_on = reviewed_on + interval_days`. Cap interval at 365 days. All date maths uses the user's local calendar date, not UTC timestamps.

Both functions are pure, live in `app/src/lib/scheduler.ts`, and need unit tests covering every rating, the ease floor, the interval cap and a month boundary.

## Data
See `supabase/schema.sql`. Tables: `user_problems`, `review_logs`. Row-level security on everything.

## Success for the first season
- A new contributor can run the app in under 10 minutes using mock mode.
- 15 or more well-written issues at easy, medium and hard levels.
- Every merged PR passes lint and tests.

## Non-goals
Recall does not host problem statements or editorials. It stores titles, links and the user's own notes.
