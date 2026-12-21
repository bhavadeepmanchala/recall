# Recall: architecture

## Overview
A single-page React app. All data access goes through one interface so the backend can change without touching the UI.

```
UI (pages, components)
   |
hooks (useProblems, useDueToday, useStats)
   |
Repository interface  <---- the seam
   |            |
MockRepository  SupabaseRepository
(in-memory)     (Supabase Auth + Postgres)
```

## Folder structure (inside app/)

```
src/
  main.tsx, App.tsx, routes.tsx
  pages/        Landing, Today, Problems, Sheets, Dashboard, Login, Signup, Settings
  components/   ui/ (buttons, inputs, badges), layout/, landing/ (heavy effects live here only)
  data/
    repository.ts          interface + types
    mockRepository.ts      sample data, in memory
    supabaseRepository.ts  real implementation
    index.ts               picks one using VITE_DATA_SOURCE
  lib/
    scheduler.ts           pure scheduling functions (+ scheduler.test.ts)
    stats.ts               streaks, topic strength (+ tests)
    sheets.ts              loads and validates sheet JSON
  styles/       tokens.css (design tokens), global.css
  test/         setup files
```

## Repository interface (sketch)

```ts
export type Platform = 'leetcode'|'codeforces'|'codechef'|'geeksforgeeks'|'hackerrank'|'other';
export type Difficulty = 'easy'|'medium'|'hard';
export type Rating = 1|2|3|4; // Again, Hard, Good, Easy

export interface Problem {
  id: string; title: string; url?: string; platform: Platform; topic: string;
  difficulty: Difficulty; notes?: string; sheetSlug?: string; sheetItemKey?: string;
  solvedOn: string; reps: number; intervalDays: number; ease: number;
  dueOn: string; lastRating?: Rating;
}

export interface Repository {
  getSession(): Promise<{ userId: string; email: string } | null>;
  signUp(email: string, password: string): Promise<void>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;

  listProblems(): Promise<Problem[]>;
  addProblem(input: NewProblem, confidence: 'struggled'|'okay'|'smooth'): Promise<Problem>;
  updateProblem(id: string, patch: Partial<NewProblem>): Promise<Problem>;
  deleteProblem(id: string): Promise<void>;
  reviewProblem(id: string, rating: Rating): Promise<Problem>;
  listReviews(sinceIso: string): Promise<ReviewLog[]>;
}
```

The mock repository must behave like the real one (same scheduling, same validation) so UI work is trustworthy.

## Auth and security
- Supabase Auth, email and password.
- The anon key is public by design; safety comes from row-level security in `schema.sql`.
- Never use the service-role key in the browser or in this repo.

## Hosting
Static build deployed to any static host. No server of our own. Contributors use their own free Supabase project.

## Testing
Vitest for `lib/` (scheduler, stats, sheets) and for repository behaviour against the mock. React Testing Library for the Today page flow (rate a problem and see it leave the list).

## Future seams
- Browser extension in `extension/` sharing `lib/` and talking to Supabase with the user's own session.
- Platform importers (Codeforces has a public API).
- Optional sync API behind the same Repository interface.
