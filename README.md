# JURIS — Your personal learning companion.

A premium personal AI tutor for a law student in India. Built to feel calm, private and
encouraging: patient explanations, structured exam answers, honest case-law explainers,
gentle quizzes, and a little note from someone who believes in her.

---

## 1. What this is (honest status)

This repository contains a **fully working mobile-first web application** (Next.js 16 +
TypeScript + Tailwind CSS 4 + shadcn/ui), installable as a **PWA** on Android, with a real
AI backend and local persistence.

> **About the APK:** a real, installable debug APK **has been built from this project**:
> `android-output/JURIS-debug.apk` (see `android-output/README-INSTALL.md`). It is a
> Capacitor shell (`com.juris.lawtutor`) that connects to the hosted backend over HTTPS —
> the server-side AI calls and the SQLite database cannot live inside an APK. Rebuild it
> any time with `scripts\build-apk.cmd`.

### Genuinely working today
| Feature | Status |
|---|---|
| Boot animation (particles → glowing orb → wordmark → tagline) | ✅ first launch + replay; quick splash afterwards |
| Personal welcome message ("A Little Note") | ✅ exact fixed text (not editable anywhere), first launch + revisit via heart icon |
| Home dashboard | ✅ greeting, primary action, continue learning, study modes, subjects, progress |
| AI Tutor chat | ✅ live AI, 6 teaching modes, subject context, exam marks (2/5/10/15) |
| Suggested questions, copy, save-as-note, retry on failure | ✅ |
| Conversation history (persisted, restorable, deletable) | ✅ |
| Subject selection (20 searchable subjects) | ✅ |
| Quiz Me (AI-generated MCQs, instant feedback, explanations, retry missed) | ✅ |
| Study progress (topics: learning / understood / needs revision) | ✅ student-controlled, never auto-assumed |
| Quiz history & saved explanations & personal notes | ✅ |
| Settings: Gemini status, replay intro, ambient sound (off by default) | ✅ |
| PWA: manifest, icons, service worker, installable on Android | ✅ |
| Reduced-motion preference respected | ✅ |
| Android back button navigates in-app | ✅ |

### Requires configuration (by design)
- **Live AI:** Google Gemini is the only provider. The application owner sets
  `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`) in the **server** environment (§4);
  end users never supply a key. Without a key the app still runs, and chat/quiz return a
  clear "AI not connected" error — never a fake AI response.

### Planned for a future version (not implemented, not pretended)
- PDF upload & retrieval-augmented study material (the architecture keeps prompts and
  providers separate to make this easy).
- Syllabus-aware retrieval and advanced exam analytics.

---

## 2. Tech stack

- **Next.js 16 (App Router)** — single user-visible route `/` (the whole app is a
  client-side experience, like a native app).
- **TypeScript** throughout, strict.
- **Tailwind CSS 4 + shadcn/ui** (New York) with a custom JURIS dark design system.
- **Prisma ORM + SQLite** — conversations, messages, subjects, topic progress, quiz
  results, notes, app settings.
- **Zustand** for app/tutor/quiz state.
- **@google/genai** (server-side only) — Google Gemini is the app's only AI provider,
  configured entirely through server environment variables.
- **Framer Motion** for gentle transitions.

---

## 3. Run it locally

> **Permanent cloud deployment:** the app's production home is Vercel + Neon
> PostgreSQL — follow **[DEPLOYMENT.md](./DEPLOYMENT.md)**. The steps below are
> for local development.

```bash
# 1. Install dependencies
npm install

# 2. Create your environment file (copy .env.example to .env)
#    → set DATABASE_URL + DIRECT_URL (Neon PostgreSQL) and GEMINI_API_KEY (§4)

# 3. Create the database schema (safe, explicit — never resets data)
npm run db:deploy    # prisma migrate deploy over the DIRECT_URL connection

# 4. Start (development)
npm run dev          # → http://localhost:3000
```

Production build:

```bash
npm run build             # prisma generate && next build (Vercel-style)
npm run build:standalone  # adds a self-hostable .next/standalone bundle
                         # (serve with scripts\start-juris-backend.cmd)
```

---

## 4. Environment variables (server-side only — never in the app)

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | yes | Neon **pooled** PostgreSQL connection (app traffic) — host contains `-pooler`; add `?sslmode=require&pgbouncer=true&connection_limit=1` |
| `DIRECT_URL` | yes | Neon **direct** PostgreSQL connection — used only by migrations / admin commands |
| `GEMINI_API_KEY` | yes | Google AI Studio key — **kept only in server env** (create at aistudio.google.com/apikey) |
| `GEMINI_MODEL` | no | Model override; default `gemini-3.5-flash-lite` (fast, free-tier friendly) |
| `GEMINI_TIMEOUT_MS` | no | Gemini request timeout in ms (default 90000; use 45000 on Vercel Hobby) |

### Connecting Gemini

```env
GEMINI_API_KEY=your-key-from-aistudio.google.com
GEMINI_MODEL=gemini-3.5-flash-lite
```

All model requests flow through JURIS's own `/api/chat` and `/api/quiz` routes — the key
never reaches the client or the Android APK. Timeouts (90 s), automatic retries with
exponential backoff for transient failures (Google recommends it for 429/503), and clear
rate-limit/quota/timeout/auth error states are built in. Prompts live in
`src/lib/ai/prompts.ts`, fully separated from UI code. **Where to configure on a host:**
set `GEMINI_API_KEY` / `GEMINI_MODEL` in your hosting provider's server-side environment
settings (Render/Railway/Vercel dashboard, or the server's `.env` when self-hosting) —
never in frontend or `NEXT_PUBLIC_*` variables.

If the free tier reports frequent transient 503s or 429s, remember the model is
switchable via `GEMINI_MODEL` — e.g. `gemini-3.5-flash-lite` (default, highest
free allowance) or `gemini-3.6-flash` (better quality; its free tier is capped
at ~20 requests/day, so enable billing before relying on it).

---

## 5. Install on Android as a PWA (zero build steps)

1. Deploy the app to any HTTPS host (Vercel works out of the box — set the env vars in the
   project dashboard; SQLite needs a persistent disk, so for Vercel prefer a hosted
   Postgres by swapping the Prisma provider, or use Railway/Render/Vultr with a volume).
2. Open the URL in **Chrome on Android** → menu ⋮ → **"Add to Home screen" / "Install app"**.
3. JURIS launches full-screen from the home screen with its own icon, offline app shell,
   and no browser bars.

---

## 6. Android APK (Capacitor) — built and ready

**Where it is:** `android-output/JURIS-debug.apk` — a debug build, installable on any
Android 7+ phone today. Full install and usage instructions live in
`android-output/README-INSTALL.md`.

**How it works:** the Next.js application runs on a server (the AI provider and the
SQLite database must stay server-side). The APK ships a small branded launcher page
that verifies the backend is reachable over HTTPS and then loads the full JURIS
experience inside a native WebView — boot animation, personal note, tutor, quizzes,
progress and history all work exactly as in the browser.

| Path | Purpose |
|---|---|
| `mobile/www/` | Bundled launcher (connector) page + `backend.json` (the backend address the app ships with) |
| `capacitor.config.ts` | App id `com.juris.lawtutor`, app name, `allowNavigation` (in-WebView hosts), splash config |
| `android/` | Generated Capacitor 8 Android project (compileSdk 36, minSdk 24) |
| `mobile/assets/` + `scripts/generate-mobile-assets.mjs` | Launcher icons & splash generated from the PWA orb artwork |
| `scripts/start-juris-backend.cmd` | One-click backend + HTTPS tunnel launcher (use after a reboot) |
| `scripts/build-apk.cmd` | One-command APK rebuild (uses the JDK/SDK bootstrapped under `.build-info/`) |
| `scripts/test-connector.cjs` | Launcher logic test (happy path + unreachable-server path) |

Behaviour guarantees: only `https://` backends are accepted (no cleartext, and the
Android manifest does not enable it), every non-backend link opens in the system
browser, and **no API keys or secrets are ever embedded in the APK** — credentials live
only in the server's environment (§4).

---

## 7. Project structure

```
prisma/schema.prisma          Data model (conversations, messages, topics, quizzes, notes, settings)
public/icons/ + sw.js         PWA icons & service worker
scripts/generate_icons.py     Icon generator (Pillow)
src/app/                      layout, globals.css, manifest, single-page route
src/app/api/                  chat · quiz · conversations · subjects · topics · quizzes · notes · settings · ai-status
src/lib/ai/                   provider.ts (Google Gemini via @google/genai) · prompts.ts
src/lib/                      subjects.ts (20-subject catalog) · api.ts · ambient.ts · constants.ts
src/store/                    app-store · tutor-store · quiz-store (Zustand)
src/components/juris/         JurisApp shell, BootAnimation, WelcomeNote, HomeView, TutorView,
                              ChatBubble, HistorySheet, SubjectsView, QuizView, ProgressView,
                              NotesView, SettingsView, shared primitives
```

---

## 8. Design & integrity notes

- Permanent dark theme by design: deep black/midnight purple, violet–lavender accents,
  controlled glassmorphism, soft glows, generous spacing, 16 px+ body text, WCAG-minded
  contrast, safe-area insets, 44 px touch targets.
- The tutor's charter (in `src/lib/ai/prompts.ts`) forbids inventing provisions, cases,
  citations or holdings; requires noting IPC↔BNS / CrPC↔BNSS / Evidence↔BSA framework
  differences; structures exam answers by marks; and keeps JURIS an educational assistant,
  not a substitute for a lawyer.
- Topic mastery is **only** marked by the student — never auto-assumed from opening a topic.
- When Gemini isn't configured on the server, chat and quiz return a clear
  "AI not connected" error — never a fake AI response.

Made with care, for one very special law student. ❤️
