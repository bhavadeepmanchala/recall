# Manual test checklist: Supabase mode

Run these checks against your own Supabase project after running `supabase/schema.sql` in the SQL Editor and setting `VITE_DATA_SOURCE=supabase`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_ANON_KEY` in `app/.env.local`.

## Setup checks

- [ ] **Missing env error screen:** Temporarily clear `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` while `VITE_DATA_SOURCE=supabase`, reload, and confirm an in-app error screen names the missing variable(s) instead of showing a blank page. Restore `.env.local` afterwards.
- [ ] **Mock mode fallback:** With `VITE_DATA_SOURCE=mock` (or no `.env.local`), confirm the app opens `/today` directly without login and Settings shows `"You're using sample data."`.

## Auth & account isolation

- [ ] **Signed-out protection:** Visit `/today`, `/problems`, `/sheets`, `/dashboard`, and `/settings` while signed out; confirm each redirects to `/login`.
- [ ] **Landing CTA:** On `/`, confirm "Start revising" points to `/signup` in `supabase` mode.
- [ ] **Sign up (validation):** On `/signup`, try an invalid email and a password shorter than 8 characters; confirm inline errors appear and focus moves to the first invalid input.
- [ ] **Sign up & confirm email:** Sign up with a real email (account A) with Email Confirmation enabled in Supabase Auth. Confirm the non-error `"Check your email"` message appears, then open the confirmation link from your inbox.
- [ ] **Wrong-password error text:** On `/login`, enter account A's email with the wrong password; confirm a clear inline error appears (`"That email and password don’t match. Check them and try again."`, no apology).
- [ ] **Sign in:** Log in with account A's correct password; confirm redirect to `/today`, and visiting `/login` or `/signup` redirects back to `/today`.
- [ ] **Settings view:** Open `/settings` and confirm account A's email is shown alongside a **Sign out** button.

## Persistence & RLS

- [ ] **Add a problem:** Add a problem (e.g. "Two Sum", confidence **Struggled**) and verify it appears in `/problems` (and on `/today` if `solvedOn` makes it due, or check its next review date).
- [ ] **Rate a problem:** Add a problem or review a due problem on `/today` (e.g. **Good** or **Easy**); confirm it leaves `/today` and a corresponding row appears in `public.review_logs` in Supabase Table Editor.
- [ ] **Refresh persistence:** Hard-refresh the browser on `/problems` and `/dashboard`; confirm the added problem, updated schedule, and review stats persist from Postgres.
- [ ] **Sign out & second account isolation:** Click **Sign out** in `/settings`, confirm redirect to `/login`, then sign up / sign in with a second account (account B). Confirm account A's problems and reviews are NOT visible anywhere (Today, Problems, Dashboard).
- [ ] **Delete a problem:** On account A (or B), add a problem, delete it from `/problems`, refresh the page, and confirm it stays deleted (along with its `review_logs` rows).
