# AthleteTrack

A bold, sporty fitness tracking web app — Dashboard, Performance, Planning, Goals, and Calories — built with React, Vite, and Tailwind CSS. Multi-user: every account has its own private data, stored in Supabase (Postgres + Auth + Storage) and synced across every device you sign into.

## Requirements

- [Node.js](https://nodejs.org/) 18 or newer (includes `npm`)
- A free [Supabase](https://supabase.com) project
- A free [Vercel](https://vercel.com) account, if you want to deploy it publicly

## 1. Set up Supabase

1. Create a project at [supabase.com](https://supabase.com) (free tier).
2. Open **SQL Editor** and run, in order:
   - [`supabase/schema.sql`](supabase/schema.sql) — creates all tables + row-level security policies (each user can only ever see their own rows).
   - [`supabase/storage_policies.sql`](supabase/storage_policies.sql) — lets each user upload/view/delete only their own meal photos.
   - [`supabase/api_usage.sql`](supabase/api_usage.sql) — tracks each account's daily Claude usage so the shared API key (see below) can't be run up without limit.
3. Open **Storage** → **New bucket** → name it exactly `meal-photos` → **Private**.
4. Open **Project Settings → API** and copy the **Project URL** and the **anon / publishable** key (never the `service_role` key — that one is secret and must never be used in this frontend app).
5. (Optional, for easier local testing) **Authentication → Providers → Email** → uncheck **Confirm email** so sign-ups work immediately without clicking an email link. Re-enable it before sharing the app publicly if you want that verification step.

## 2. Configure environment variables

Create `.env.local` in the project root:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

This file is git-ignored — never commit it.

## 3. Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`), sign up for an account, and start using the app.

To build a production bundle:

```bash
npm run build
npm run preview
```

## AI meal analysis (shared Anthropic key)

The Calories section can analyze a meal photo with Claude (vision) to estimate calories and macros — and it works for every user automatically, with **no per-user API key**. This is intentional: the Anthropic key is held only in a server-side environment variable (`ANTHROPIC_API_KEY`, no `VITE_` prefix) read by the two serverless functions in [`api/`](api), never shipped to the browser. The frontend calls those functions instead of Anthropic directly, and each function first checks a per-account daily limit (20/day by default, see `DAILY_LIMIT` in `api/_lib/rateLimit.js`) via the `try_increment_api_usage` Supabase function, so no single account can run up unlimited usage on your key.

**Important — this only works once deployed to Vercel** (or when running `vercel dev` locally with the Vercel CLI). Plain `npm run dev` serves only the Vite frontend; it has no serverless runtime, so `/api/analyze-meal` and `/api/recalculate-item` will 404 locally. Everything else in the app works fine with `npm run dev` — only AI meal analysis needs the deployed (or `vercel dev`) environment.

## Deploying to Vercel

1. Push this project to a GitHub repo.
2. On [vercel.com](https://vercel.com), **Add New Project** → import that repo (Vercel auto-detects Vite; no config needed beyond the defaults).
3. Under **Environment Variables**, add:
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` — same values as your `.env.local`.
   - `ANTHROPIC_API_KEY` — your Anthropic key (`sk-ant-...`), **without** a `VITE_` prefix so it stays server-only and is never bundled into the frontend.
4. Deploy. `vercel.json` in this repo already rewrites all routes to `index.html` so direct links (e.g. `/performance/<id>`) and page refreshes work correctly with React Router.

## Exporting / clearing your data

In **Settings → Data**:

- **Export Data (JSON)** — downloads a single JSON file with everything in your account: exercises, sessions, goals, planning, calorie log, and settings.
- **Clear All Data** — permanently deletes every row you own across all tables (your login itself is untouched). This cannot be undone.

## Project structure

```
api/
  analyze-meal.js        Serverless function — Claude vision call (shared key, rate-limited)
  recalculate-item.js    Serverless function — Claude text call for portion-size recalculation
  _lib/                  Shared server-only helpers (never imported by frontend code)
supabase/
  schema.sql             Tables + row-level security policies
  storage_policies.sql   Storage policies for the meal-photos bucket
  api_usage.sql          Daily per-account usage tracking + rate-limit function
src/
  components/    UI building blocks, grouped by section (dashboard, performance, planning, goals, calories, common, layout, auth)
  contexts/      AuthContext.jsx — Supabase session/user, sign up/in/out
  pages/         One top-level component per route, plus Login.jsx
  services/      supabaseClient.js, dataService.js (Supabase CRUD), storageService.js (photo uploads/signed URLs), anthropicService.js (calls the /api proxy)
  hooks/         useAppData.js (data fetch + same-tab refresh), useSettings.js, usePlanning.js, useSignedUrl.js, useKeyPress.js
  utils/         date, exercise-math, goal-progress, and formatting helpers
```

## Tech stack

- React 18 + React Router v6
- Vite
- Supabase (Postgres, Auth, Storage) via `@supabase/supabase-js`
- Vercel Serverless Functions (`api/`) — proxy Claude calls so the shared Anthropic key never reaches the browser
- Tailwind CSS
- Recharts (progression line chart, macro donut chart)
- Web Speech API (`SpeechRecognition`) for optional meal audio notes
