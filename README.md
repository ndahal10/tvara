# Tvara

**AI-powered adaptive running coach that generates personalized training plans from your run data.**

🔗 **[tvara-app.com](https://tvara-app.com)**

---

## Access

Tvara is invite-only. Request access at [tvara-app.com](https://tvara-app.com) — submissions are reviewed manually and approved users receive a password creation link.

Questions? Email [tvara.app@gmail.com](mailto:tvara.app@gmail.com)

---

## What it does

Most running plans are static — they don't know you missed a workout, had a rough week, or just ran a PR. Tvara is different. After every run you log, it analyzes your full training history and uses AI to regenerate a personalized weekly plan that adapts to where you actually are.

**Core loop:**
1. User logs a run (distance, pace, heart rate, notes)
2. Server verifies the session and fetches their profile + recent runs from Supabase
3. AI generates a structured, adaptive training plan
4. Plan is validated with Zod and stored — dashboard updates instantly

**Race prediction (VDOT):**

After logging pace data, the dashboard computes your VDOT score — an effective VO₂max derived from the Jack Daniels & Gilbert (1979) formula. This produces:
- Predicted finish times for 5K, 10K, and half marathon
- Exact training zones (Easy / Marathon / Threshold / Interval / Repetition) in min/mile
- A confidence rating and AI-generated reasoning based on the quality of your training data

Predictions adjust in real time based on how you're feeling that day.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16, TypeScript, Tailwind CSS v4 |
| Auth | Supabase Auth (email/password + Google OAuth) |
| Database | Supabase Postgres (row-level security) |
| AI | Large language model API |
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
race_predictions  — VDOT score, predicted race times, training zones, AI reasoning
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
  ├─ Call AI API
  ├─ Validate response with Zod schema
  └─ Write plan → Postgres, return to client
```

### Admin Dashboard

A protected `/admin` section (requires `app_metadata.is_admin = true`) provides:

- **Overview** — live stats: total users, runs, plans, active users this week
- **Metrics** — hourly response time and error rate charts over the last 24h
- **Waitlist** — review access requests, approve or reject per entry

All API routes are instrumented via a `withMetrics` HOF that fire-and-forgets a row into `request_metrics` after each request.

### Landing Page

Single-page layout with entrance animations and a full-screen hamburger overlay nav. Sections: hero (cream `#e7e3dd` bg) → what it is → how it works → who it's for → origin story → CTA. No separate /about page — the story lives inline.

### Authentication & Access Control

- Supabase `onAuthStateChange` drives an `AuthContext` that wraps the app
- `ProtectedRoute` redirects unauthenticated users to `/login`
- Sign-up is waitlist-gated: new users submit name/email/reason and are manually approved
- Approved users return to the sign-up flow, which detects their approved status and presents a password creation step
- Google OAuth uses the redirect flow via `/auth/callback`
- API routes verify JWTs server-side with the service-role admin client

### Theme System

Custom light/dark toggle — no third-party library. Default is light mode.
- Brand colors: `#8d0b0b` (deep red), `#e7e3dd` (cream)
- Dark palette: warm dark `#181510` background, not blue-tinted
- Light palette: clean white with warm-tinted surfaces
- Theme stored in `localStorage`, toggled via `ThemeContext`, applied via `data-theme` on `<html>`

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
