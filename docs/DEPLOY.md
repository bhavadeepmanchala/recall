# Deploying Recall

Recall is a static React + Vite single-page application in `app/` backed by Supabase Auth and Postgres.

## 1. Vercel project settings

When importing the repository into Vercel, configure:

| Setting | Value |
|---|---|
| **Framework Preset** | `Vite` |
| **Root Directory** | `app` |
| **Include files outside Root Directory** | **Enabled** (required so `app/src/lib/sheets.ts` can bundle `sheets/*.json`) |
| **Build Command** | `npm run build` |
| **Output Directory** | `dist` |
| **Install Command** | `npm ci` |
| **Node.js Version** | `22.x` (matches `.nvmrc` and `app/package.json` `engines.node`) |

SPA routing is handled by [`app/vercel.json`](../app/vercel.json), which rewrites routes such as `/today` and `/problems` to `/index.html`.

## 2. Environment variables

Set these in **Vercel Project → Settings → Environment Variables** (for Production, and Preview if needed):

| Variable | Value | Where read |
|---|---|---|
| `VITE_DATA_SOURCE` | `supabase` | `app/src/data/index.ts` (defaults to `mock` when unset) |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` | `app/src/data/supabaseClient.ts` |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase public `anon` key | `app/src/data/supabaseClient.ts` |

> **Note:** `VITE_REPO_URL` appears in `.env.example` and `app/src/vite-env.d.ts`, but is not currently read by the app code.
> **Security:** Never add the Supabase `service_role` key to Vercel, GitHub, or any `.env` file.

## 3. Supabase Auth URL configuration

In **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL**: your production URL, e.g. `https://<your-app>.vercel.app`
- **Redirect URLs**:
  - `https://<your-app>.vercel.app/**`
  - `http://localhost:5173/**` (for local development)
  - Optional for Vercel preview deployments: `https://*-<your-vercel-scope>.vercel.app/**`

In **Authentication → Providers → Email**, keep **Confirm email** enabled for production.

## 4. GitHub Actions keep-alive secrets

[`.github/workflows/keep-alive.yml`](../.github/workflows/keep-alive.yml) runs daily at `04:17 UTC` (and via manual `workflow_dispatch`) on `bhavadeepmanchala/recall` only, making 3 small `GET` requests to `/rest/v1/user_problems?select=id&limit=1` so the free-tier Supabase project does not pause from inactivity.

Add these in **GitHub Repository → Settings → Secrets and variables → Actions → Repository secrets**:

- `SUPABASE_URL`: `https://<project-ref>.supabase.co`
- `SUPABASE_ANON_KEY`: your Supabase public `anon` key

You can test the workflow immediately from **GitHub → Actions → Supabase Keep-Alive → Run workflow**.

## 5. Restoring a paused Supabase project

Free-tier Supabase projects pause after 7 days of inactivity. If your project is paused:

1. Open the [Supabase Dashboard](https://supabase.com/dashboard) and select the paused project.
2. Click **Restore project** and wait a few minutes for the database and Auth services to become **Active**.
3. Run **GitHub → Actions → Supabase Keep-Alive → Run workflow** (or sign in on the deployed site) to confirm it responds with HTTP `200`.
