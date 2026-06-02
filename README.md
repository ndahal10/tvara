# Tvara

**AI-powered adaptive running coach that generates personalized training plans from your run data.**

🔗 **[your-vercel-url]**

---

## Access

Tvara is invite-only. Request access from the login page — submissions are reviewed manually and approved users receive instructions to create their account.

---

## What it does

Most running plans are static — they don't know you missed a workout, had a rough week, or just ran a PR. Tvara is different. After every run you log, it analyzes your full training history and uses the Anthropic API to regenerate a personalized weekly plan that adapts to where you actually are.

**Core loop:**
1. User logs a run (distance, pace, heart rate, notes)
2. Server verifies the session and fetches their profile + recent runs from Supabase
3. Anthropic API generates a structured, adaptive training plan
4. Plan is validated with Zod and stored — dashboard updates instantly

**Race prediction (VDOT):**

After logging pace data, the dashboard computes your VDOT score — an effective VO₂max derived from the Jack Daniels & Gilbert (1979) formula. This produces:
- Predicted finish times for 5K, 10K, and half marathon
- Exact training zones (Easy / Marathon / Threshold / Interval / Repetition) in min/mile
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
waitlist          — access requests: name, email, reason, status (pending/approved/rejected)
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for ER diagrams, sequence diagrams, and VDOT formula reference.

All user-facing tables use row-level security — users can only read and write their own rows.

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

A protected `/admin` section (requires `app_metadata.is_admin = true`) provides:

- **Overview** — live stats: total users, runs, plans, active users this week
- **Metrics** — hourly response time and error rate charts over the last 24h
- **Waitlist** — review access requests, approve or reject per entry

All API routes are instrumented via a `withMetrics` HOF that fire-and-forgets a row into `request_metrics` after each request.

### Authentication & Access Control

- Supabase `onAuthStateChange` drives an `AuthContext` that wraps the app
- `ProtectedRoute` redirects unauthenticated users to `/login`
- Sign-up is waitlist-gated: new users submit name/email/reason and are manually approved
- Approved users return to the sign-up flow, which detects their approved status and presents a password creation step
- Google OAuth uses the redirect flow via `/auth/callback`
- API routes verify JWTs server-side with the service-role admin client

---

## Engineering Decisions

**Why Supabase over Firestore?**
Postgres gives proper relational queries, row-level security at the database layer, and a migration-based schema — all without managing a separate backend.

**Why validate LLM output with Zod?**
LLMs are non-deterministic. Without validation, a slightly different response shape would silently break the dashboard. Zod gives a clear contract between the AI layer and the data layer.

**Why regenerate the full plan on every log?**
Training context accumulates. A single hard run might not change much, but three consecutive hard runs should. Regenerating from the full history window each time keeps the plan genuinely adaptive.

**Why a custom theme system instead of next-themes?**
Fewer dependencies, full control over the initialization logic (localStorage → OS preference), and direct `data-theme` attribute manipulation that works cleanly with both CSS variables and Tailwind's dark variant.

---

## Running Locally

```bash
git clone <repo-url>
cd tvara
npm install
```

Create a `.env.local` file:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
ANTHROPIC_API_KEY=
```

Run the Supabase migration (or paste it into the SQL Editor in your Supabase project):

```bash
supabase db push
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).
