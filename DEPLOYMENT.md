# JURIS — Permanent Free-Tier Deployment (Vercel Hobby + Neon Free)

This guide moves JURIS off the PC-tunnel setup to a permanent cloud deployment:

| Piece | Free tier | Role |
|---|---|---|
| **Vercel (Hobby)** | Yes | Hosts the Next.js app + all API routes at a permanent HTTPS URL |
| **Neon (Free)** | Yes | PostgreSQL database (replaces the local SQLite file) |
| **Google AI Studio** | Free quota | Gemini API — called only by the server, key never in the client |

The Android APK launcher connects automatically to the production deployment
bundled inside the app — the student never enters anything. If the address
ever changes, `scripts\point-apk-at-production.cmd` updates the bundle and
rebuilds the APK.

> **Never paste secrets into chats or commits.** Every credential below goes
> only into your local `.env` file or the Vercel dashboard.

---

## Step 0 — What is already prepared in this repository

- `prisma/schema.prisma` — PostgreSQL datasource with `DATABASE_URL` (pooled,
  app traffic) and `DIRECT_URL` (direct, migrations/admin).
- `prisma/migrations/20261021000000_init/` — a **safe, non-destructive** baseline
  migration (creates the 7 tables; no DROP statements).
- `scripts/migrate-sqlite-to-postgres.mjs` — moves the existing SQLite data
  (conversations, messages, subject selections, progress, quizzes, notes,
  settings) to Neon. Read-only on SQLite, idempotent upserts on Postgres.
- `npm run build` = `prisma generate && next build` (portable, Vercel-ready);
  `maxDuration = 60` and per-IP rate limits protect your Gemini quota.
- `db/custom-backup-*.db` — a backup of your SQLite data (git-ignored).

## Step 1 — Create the Neon project (≈ 3 minutes)

1. Go to **https://neon.com** → **Sign Up** (free, works with a Google account).
2. In the dashboard, create a project: e.g. name **juris**, region closest to
   you (e.g. Singapore / Mumbai if available).
3. Open the project → **Connection Details** / **Connect**.
   Neon shows two connection strings:
   - **Pooled connection** — the host contains **`-pooler`**.
     *Copy it.* On your PC, open `D:\juris-source\.env` and set:
     ```
     DATABASE_URL=<paste the -pooler string here>&pgbouncer=true&connection_limit=1
     ```
     (If the string already contains `?sslmode=require`, keep it and append the
     two extra parameters with `&` as shown.)
   - **Direct connection** — the host has **no** `-pooler`.
     *Copy it* into `.env` as:
     ```
     DIRECT_URL=<paste the direct string here>
     ```
4. Save `.env`. These same two strings will also be pasted into the Vercel
   dashboard later — nothing is committed to Git.

## Step 2 — Create the database schema (safe, explicit)

In `D:\juris-source` run:

```bat
npm run db:deploy
```

This runs `prisma migrate deploy`, which applies **only** the pending baseline
migration over the **direct** connection. It creates the tables on a fresh
database and never drops or resets anything. (To inspect the data visually:
`npx prisma studio`.)

## Step 3 — Move the existing study data (optional but recommended)

```bat
node scripts/migrate-sqlite-to-postgres.mjs
```

Reads `db/custom.db` (read-only) and upserts every row into Neon. Safe to
re-run; never duplicates. It prints a per-table summary when done.

## Step 4 — Push the repository to a private GitHub repo

1. On **https://github.com** → **New repository** → name it e.g. **juris**,
   visibility **Private** → **Create**. Do **not** add a README/license.
2. Copy the repo URL (e.g. `https://github.com/<your-name>/juris.git`).
3. In `D:\juris-source`:

   ```bat
   git remote add origin https://github.com/<your-name>/juris.git
   git push -u origin main
   ```

   The initial commit is already prepared in this repo. `.env`, the database,
   the local build toolchain and APK binaries are all git-ignored and will not
   be pushed. Sign in with your browser when Git asks.

   <details><summary>If you ever need to re-prepare the commit</summary>

   ```bat
   git init
   git add -A
   git commit -m "JURIS: Next.js 16 + Gemini + Postgres (Neon) + Capacitor Android"
   ```
   </details>

## Step 5 — Deploy to Vercel (≈ 5 minutes)

1. Go to **https://vercel.com** → **Sign Up** → **Continue with GitHub** and
   authorize Vercel to see your private repositories.
2. Dashboard → **Add New… → Project** → find **juris** → **Import**.
   Framework Preset auto-detects **Next.js**; leave Build Command
   (`npm run build`) and everything else at its default.
3. Before deploying, open **Environment Variables** and add these five
   (scope: **Production + Preview**):

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | your Neon **pooled** string (with `pgbouncer=true&connection_limit=1`) |
   | `DIRECT_URL` | your Neon **direct** string |
   | `GEMINI_API_KEY` | your Google AI Studio key |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
   | `GEMINI_TIMEOUT_MS` | `45000` (fits the Hobby 60 s function cap) |

4. Click **Deploy**. The first build takes ~2–3 minutes.
   You get a permanent URL like `https://juris-xxxx.vercel.app`.

## Step 6 — Verify

```bat
curl https://<your-app>.vercel.app/api/ai-status
```
must return `{"provider":"gemini","model":"gemini-3.5-flash-lite","configured":true,...}`.
Then check: home screen, first-launch welcome, heart-icon note, chat (real
Gemini reply), quiz, history persistence — and after a redeploy, that all of
it still works.

## Step 7 — Point the Android app at the permanent URL

```bat
scripts\point-apk-at-production.cmd https://<your-app>.vercel.app
```

This updates the bundled launcher URL + the WebView allowlist and rebuilds
`android-output\JURIS-debugv2.apk`. Reinstall the new APK on the phone —
there is no in-app configuration (by design).

## Security notes

- **Gemini quota protection:** chat/quiz are rate-limited per IP
  (default 10/min & 150/day for chat, 6/min & 60/day for quiz; tunable via
  `AI_RATE_LIMIT_PER_MINUTE` / `AI_RATE_LIMIT_PER_DAY`). The limiter is
  per-serverless-instance — an honest tripwire, not a hard global guarantee.
- Secrets live only in `.env` (local) and the Vercel dashboard — never in Git,
  the client, or the APK.
- Production logging is errors-only: conversation/note contents never appear
  in server logs.
- Keep the GitHub repository **Private**.

