# Supabase Setup Guide

This guide walks through connecting Recall to your own free Supabase project for local development or self-hosting.

## 1. Create a free Supabase project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**.
2. Choose an organization, enter a project name and database password, and pick a region close to you.
3. Wait for the project to finish provisioning.

## 2. Run the database schema

1. Open the **SQL Editor** in your Supabase dashboard.
2. Copy the entire contents of [`supabase/schema.sql`](../supabase/schema.sql), paste it into a new query, and click **Run**.
3. This creates the `user_problems` and `review_logs` tables along with their indexes and row-level security (RLS) policies.

## 3. Find your Project URL and public anon key

1. In your Supabase dashboard, go to **Project Settings → API** (or **Data API** / **API Keys**).
2. Copy:
   - **Project URL** (looks like `https://your-project-ref.supabase.co`)
   - **anon / public** key (or **Publishable** key)

> **Security warning:** Never use, copy into `.env.local`, or commit the **`service_role`** (or **secret**) key anywhere in this project. The browser must only ever see the public **`anon`** key; row-level security in `supabase/schema.sql` enforces per-user access.

## 4. Configure `app/.env.local`

From the `app/` directory, copy `.env.example` to `.env.local`:

```bash
cp ../.env.example .env.local
```

Edit `app/.env.local` and set:

```ini
VITE_DATA_SOURCE=supabase
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

## 5. Email confirmation setting

In your Supabase dashboard, check **Authentication → Providers → Email**:

- By default, **Confirm email** is enabled, so signing up sends a confirmation email before you can log in.
- For faster local development in a test project, you can toggle **Confirm email** off so new signups sign in immediately.

## 6. Switch back to mock mode

To run without a database again, change `VITE_DATA_SOURCE=mock` in `app/.env.local` (or delete `app/.env.local`) and restart `npm run dev`.

## 7. Verify row-level security (optional)

You can run the automated RLS verification script against a **dedicated test project** (never production) using two existing, confirmed test accounts:

```bash
cd app
npm run verify:rls
```

It reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `RLS_USER_A_EMAIL`, `RLS_USER_A_PASSWORD`, `RLS_USER_B_EMAIL`, and `RLS_USER_B_PASSWORD` from your environment, tests cross-user isolation, and cleans up its own test rows afterward.

For end-to-end UI verification, see [docs/MANUAL_TEST_SUPABASE.md](MANUAL_TEST_SUPABASE.md).

## Troubleshooting

- **`VITE_SUPABASE_URL is missing` / `Missing Supabase environment variables`**: Ensure `app/.env.local` exists, `VITE_DATA_SOURCE=supabase` is set, and both `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are non-empty. Restart `npm run dev` after editing `.env.local`.
- **Invalid URL or key errors**: Confirm `VITE_SUPABASE_URL` starts with `https://` and has no trailing spaces, and that you copied the **anon / public** key rather than the `service_role` key.
- **Email not confirmed**: If login fails after signup, check your inbox for the confirmation link or disable **Confirm email** in **Authentication → Providers → Email** for your dev project.
