# PaceWise

**AI-powered adaptive running coach that generates personalized training plans from your run data.**

🔗 **[pace-wise.vercel.app](https://pace-wise.vercel.app)**

---

## Join PaceWise

**The app is live — no waitlist, no invite needed.**

1. Go to **[pace-wise.vercel.app](https://pace-wise.vercel.app)**
2. Sign up with your email or Google account
3. Complete a short onboarding (name, age, fitness level, weekly mileage)
4. Do a calibration run — a single easy effort that establishes your baseline
5. Log runs after each workout and get an adaptive training plan instantly

Your training plan updates every time you log a run. The more data you provide, the more personalised it becomes.

---

## What it does

Most running plans are static — they don't know you missed a workout, had a rough week, or just ran a PR. PaceWise is different. After every run you log, it analyzes your full training history and uses the Anthropic API to regenerate a personalized weekly plan that adapts to where you actually are.

**Core loop:**
1. User logs a run (distance, pace, heart rate, notes)
2. Server verifies the session and fetches their profile + recent runs from Supabase
3. Anthropic API generates a structured, adaptive training plan
4. Plan is validated with Zod and stored — dashboard updates instantly

**Race prediction (VDOT):**

After logging pace data, the dashboard computes your VDOT score — an effective VO₂max derived from the Jack Daniels & Gilbert (1979) formula. This produces:
- Predicted finish times for 5K, 10K, and half marathon
- Exact training zones (Easy / Marathon / Threshold / Interval / Repetition) in min/mile, so every workout type has a precise target pace
- A confidence rating and reasoning from Claude based on the quality of your training data

Predictions adjust in real time based on how you're feeling that day.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS v4 |
| Auth | Supabase Auth (email/password + Google OAuth) |
| Database | Supabase Postgres (row-level security) |
| AI | Anthropic API (claude-opus-4-6) |
| Validation | Zod (structured LLM output validation) |
| Visualization | Recharts |
| Hosting | Vercel |

---

## Architecture

### Database Schema

```
profiles          — one row per user; fitness level, weekly mileage, injury history, calibration prescription
run_logs          — individual runs: distance, pace, HR, cadence, notes, calibration flag
training_plans    — AI-generated weekly plans (jsonb), versioned by prompt_version
race_predictions  — VDOT score, predicted race times, training zones, Claude reasoning
request_metrics   — API observability: route, status, response time, errors
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for ER diagrams, sequence diagrams, and VDOT formula reference.

All tables use row-level security policies — users can only read and write their own rows.

### Plan Generation Pipeline

```
POST /api/log
  │
  ├─ Verify Supabase JWT (service-role admin client)
  ├─ Write run log → Postgres
  ├─ Fetch user profile + last N run logs
  ├─ Build versioned prompt with full training context
  ├─ Call Anthropic API (claude-opus-4-6)
  ├─ Validate response with Zod schema
  └─ Write plan → Postgres, return to client
```

### Admin Dashboard

A protected `/admin` section provides real-time API observability:

- **Request metrics table** — every API call is recorded with route, method, status code, response time, and error message
- **Response time chart** — hourly average latency over the last 24h
- **Error rate chart** — percentage of failed requests per hour
- Instrumented via a `withMetrics` higher-order function that wraps API route handlers

### LLM Output Validation

The Anthropic API response is parsed against a strict Zod schema before being stored. This ensures the plan always has the expected structure — named workout days, descriptions, intensity types, distances — and fails loudly if the model drifts from the expected format. Prompt versioning is tracked so plan quality can be compared across iterations.

### Authentication & Routing

- Supabase `onAuthStateChange` drives an `AuthContext` that wraps the app
- `ProtectedRoute` component redirects unauthenticated users to login
- Google OAuth uses the redirect flow via `/auth/callback` (no popup)
- API routes verify sessions server-side with the service-role admin client
- New users flow through onboarding before reaching the dashboard

### Theme System

Custom light/dark mode — no third-party library:
- Theme state initializes from `localStorage`, falls back to OS preference via `window.matchMedia`
- A `useEffect` writes `data-theme` onto `<html>` whenever the theme changes
- CSS variables on `:root` define the dark palette; `[data-theme="light"]` overrides with light
- Smooth `transition: background 0.3s ease, color 0.3s ease` on `body`

---

## Engineering Decisions

**Why Supabase over Firestore?**
Postgres gives proper relational queries, row-level security at the database layer, and a migration-based schema — all without managing a separate backend. Supabase's server-side client integrates cleanly with Next.js SSR and API routes.

**Why validate LLM output with Zod?**
LLMs are non-deterministic. Without validation, a slightly different response shape would silently break the dashboard. Zod gives a clear contract between the AI layer and the data layer, and makes debugging prompt regressions straightforward.

**Why regenerate the full plan on every log?**
Training context accumulates. A single hard run might not change much, but three consecutive hard runs should. Regenerating from the full history window each time keeps the plan genuinely adaptive rather than just patching the prior week.

**Why a custom theme system instead of next-themes?**
Fewer dependencies, full control over the initialization logic (localStorage → OS preference), and direct `data-theme` attribute manipulation that works cleanly with both CSS variables and Tailwind's dark variant.

---

## Running Locally

```bash
git clone https://github.com/ndahal10/pace-wise
cd pace-wise
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---
