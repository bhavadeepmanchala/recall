# Recall

[![CI](https://github.com/bhavadeepmanchala/recall/actions/workflows/ci.yml/badge.svg)](https://github.com/bhavadeepmanchala/recall/actions/workflows/ci.yml)

Recall is a free, open-source DSA revision platform. You log the problems you solve, rate how well you remembered them, and Recall schedules the next revision using spaced repetition, so a problem you solved in week 1 doesn't vanish by week 6.

**Live demo:**  https://recall-chi-three.vercel.app/

> Status: first release is live. New contributors are welcome; see the [open issues](https://github.com/bhavadeepmanchala/recall/issues).

## What it does

- Log problems from any platform (LeetCode, Codeforces, CodeChef, GeeksforGeeks, HackerRank, other)
- Search, filter, edit and delete your problems, and keep your own notes
- Rate recall (Again, Hard, Good, Easy) and get the next review date automatically
- A "Due today" list so you know exactly what to revise
- Follow a problem sheet and track your progress (Blind 75 starter with 15 of 75 problems; NeetCode 150 and Striver A2Z need contributors)
- A dashboard with streaks, topic strength and weak topics
- Planned: a browser extension that logs problems for you as you solve them

## Tech

TypeScript, React, Vite, Tailwind, Framer Motion, GSAP, Supabase (auth and Postgres), Vitest.

## Run it locally

You need Node 22.12 or newer. Mock mode needs no account.

```bash
git clone https://github.com/bhavadeepmanchala/recall.git
cd recall/app
npm install
cp ../.env.example .env.local
```

To try the app with no database, keep `VITE_DATA_SOURCE=mock` in `.env.local` and run:

```bash
npm run dev
```

Run the tests with `npm test`.

## Run with your own Supabase project

See [docs/SUPABASE_SETUP.md](docs/SUPABASE_SETUP.md) for the full step-by-step setup, security notes, and troubleshooting.

### Settings

| Variable | What it does |
|---|---|
| `VITE_DATA_SOURCE` | `mock` (sample data in the browser, no account) or `supabase` |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | Your own Supabase project, for `supabase` mode |

## Current limits

"Follow sheet" is saved in the browser only for now.

## Project layout

```
app/        the web app (React + TypeScript)
supabase/   database schema and row-level security
sheets/     problem sheets as JSON (anyone can add one)
docs/       product, architecture, UI rules, issues
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md), then pick an [open issue](https://github.com/bhavadeepmanchala/recall/issues) labelled `easy`, `medium` or `hard`. Comment on it and wait to be assigned before you start.

## License

MIT. See [LICENSE](LICENSE). Third-party libraries under other terms are listed in [docs/THIRD_PARTY.md](docs/THIRD_PARTY.md).