/**
 * Typed local mirror of docs/ISSUES.md so the landing Contribute section and
 * Proof strip read real issue counts and details without scraping markdown.
 */
export type IssueLevel = 'easy' | 'medium' | 'hard'

export interface StarterIssue {
  number: number
  title: string
  level: IssueLevel
  doneWhen: string
}

export const STARTER_ISSUES: readonly StarterIssue[] = [
  // Easy
  { number: 1, title: 'Dark and light theme toggle', level: 'easy', doneWhen: 'A toggle in Settings swaps token values, choice persists, and both themes pass contrast.' },
  { number: 2, title: 'Add the remaining 60 Blind 75 problems', level: 'easy', doneWhen: 'sheets/blind75.json has all 75 items in the documented format and every link opens.' },
  { number: 3, title: 'Add NeetCode 150 as a sheet', level: 'easy', doneWhen: 'A valid sheet file exists with author credit and checked links.' },
  { number: 4, title: 'Export problems to CSV', level: 'easy', doneWhen: 'A button on Problems downloads a CSV with all fields.' },
  { number: 5, title: 'Import problems from CSV', level: 'easy', doneWhen: 'A file in the export format is validated and imported, with a clear error for bad rows.' },
  { number: 6, title: 'Keyboard shortcuts on Today', level: 'easy', doneWhen: 'Keys 1 to 4 rate the focused card, with a visible hint and a test.' },
  { number: 9, title: 'Add a topic picker with suggestions', level: 'easy', doneWhen: 'The topic field suggests existing topics as you type.' },

  // Medium
  { number: 10, title: 'Add Striver A2Z as a sheet', level: 'medium', doneWhen: 'The sheet file includes topic grouping and all links are checked.' },
  { number: 11, title: 'Streak calendar heatmap', level: 'medium', doneWhen: 'The dashboard shows the last 12 weeks of review activity, accessible and responsive.' },
  { number: 12, title: 'Daily review limit setting', level: 'medium', doneWhen: 'Users can cap reviews per day and overflow rolls to the next day, with tests.' },
  { number: 13, title: 'Edit and delete review history', level: 'medium', doneWhen: 'A mistaken rating can be undone and the schedule recomputed correctly.' },
  { number: 14, title: 'Browser notification reminder', level: 'medium', doneWhen: 'An opt-in reminder fires when problems are due and the app is open.' },
  { number: 15, title: 'Search across notes', level: 'medium', doneWhen: 'The Problems search matches titles and notes with highlighting.' },
  { number: 16, title: 'E2E smoke tests with Playwright', level: 'medium', doneWhen: 'A CI job covers sign up in mock mode, add problem, and rate problem.' },

  // Hard
  { number: 17, title: 'Browser extension for LeetCode', level: 'hard', doneWhen: 'A Manifest V3 extension detects an accepted submission and adds the problem after confirmation.' },
  { number: 18, title: 'Codeforces importer', level: 'hard', doneWhen: 'A user can connect a handle and import accepted submissions using the public API without duplicates.' },
  { number: 19, title: 'Smarter scheduling (per-topic ease)', level: 'hard', doneWhen: 'The scheduler adapts to a user’s recall rate per topic, with a written comparison and tests.' },
  { number: 20, title: 'Offline support and sync', level: 'hard', doneWhen: 'The app works offline and syncs without losing reviews, with conflict handling documented.' },
  { number: 21, title: 'Email reminders', level: 'hard', doneWhen: 'A scheduled job emails users with due problems, respecting an opt-out.' },
]
