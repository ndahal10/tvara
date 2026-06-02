# Tvara — Architecture

## System Overview

```mermaid
graph TD
    Browser["Browser (Next.js client)"]
    MW["Next.js Middleware\n(session refresh + CSP)"]
    AppRoutes["App Routes\n(/dashboard, /log, /calibration, /onboarding)"]
    API["API Routes\n(/api/log · /api/predict · /api/calibration-run)"]
    AdminAPI["Admin API Routes\n(/api/admin/*)"]
    Supabase["Supabase\n(Auth + Postgres)"]
    Anthropic["Anthropic API\n(claude-opus-4-6)"]
    Vercel["Vercel\n(hosting + edge)"]

    Browser -->|"every request"| MW
    MW --> AppRoutes
    MW --> API
    MW --> AdminAPI
    AppRoutes -->|"Supabase JS client\n(uses RLS session)"| Supabase
    API -->|"service-role admin client\n(bypasses RLS)"| Supabase
    AdminAPI -->|"service-role admin client\n(bypasses RLS)"| Supabase
    API -->|"structured output\n(Zod schema)"| Anthropic
    Vercel --> MW
```

---

## Database Schema

```mermaid
erDiagram
    auth_users {
        uuid id PK
    }

    profiles {
        uuid id PK
        text name
        int age
        text gender
        real weight_lbs
        text fitness_level
        real weekly_mileage_miles
        text injury_history
        int availability_days
        jsonb calibration_prescription
    }

    run_logs {
        uuid id PK
        uuid user_id FK
        date date
        real distance_miles
        real duration_minutes
        real average_pace_mins_per_mile
        int average_heart_rate
        int max_heart_rate
        int cadence
        text notes
        bool is_calibration
    }

    training_plans {
        uuid id PK
        uuid user_id FK
        timestamptz generated_at
        text prompt_version
        jsonb weekly_plan
        text reasoning
        bool is_active
    }

    race_predictions {
        uuid id PK
        uuid user_id FK
        timestamptz created_at
        smallint feeling_level
        text feeling_note
        real vdot
        jsonb predictions
        jsonb training_zones
        text confidence
        text reasoning
    }

    request_metrics {
        uuid id PK
        text route
        text method
        int status_code
        int response_time
        timestamptz timestamp
        text error_message
    }

    waitlist {
        uuid id PK
        text name
        text email
        text reason
        text status
        timestamptz created_at
        timestamptz approved_at
    }

    contact_messages {
        uuid id PK
        text name
        text email
        text message
        timestamptz created_at
    }

    auth_users ||--o| profiles : "1-to-1"
    auth_users ||--o{ run_logs : "1-to-many"
    auth_users ||--o{ training_plans : "1-to-many"
    auth_users ||--o{ race_predictions : "1-to-many"
```

All user-facing tables have Row Level Security enabled. Users can only read and write their own rows. API routes use the service-role admin client which bypasses RLS. The `waitlist` table has a public insert policy (anyone can submit) and no user read policy — reads go through the admin API only.

---

## Waitlist & Access Control Flow

```mermaid
sequenceDiagram
    participant User
    participant Login as /login (signup mode)
    participant WaitlistAPI as POST /api/waitlist
    participant CheckAPI as POST /api/waitlist/check
    participant AdminUI as /admin/waitlist
    participant AdminAPI as PATCH /api/admin/waitlist/[id]
    participant DB as Supabase Postgres

    User->>Login: fills name / email / reason
    Login->>WaitlistAPI: { name, email, reason }
    WaitlistAPI->>DB: check for existing email
    DB-->>WaitlistAPI: not found
    WaitlistAPI->>DB: INSERT waitlist (status=pending)
    WaitlistAPI-->>Login: 201 Created
    Login-->>User: confirmation screen

    Note over AdminUI,AdminAPI: Admin approves
    AdminUI->>AdminAPI: PATCH { action: "approve" }
    AdminAPI->>DB: UPDATE status=approved, approved_at=now()
    DB-->>AdminAPI: ok
    AdminAPI-->>AdminUI: 200 ok

    Note over User,Login: Approved user returns
    User->>Login: fills email (already approved)
    Login->>WaitlistAPI: { name, email, reason }
    WaitlistAPI->>DB: check — found, status=approved
    WaitlistAPI-->>Login: 409 "already been approved"
    Login-->>User: password creation step
    User->>Login: sets password → signUp()
```

---

## Training Plan Pipeline

```mermaid
sequenceDiagram
    participant Client
    participant API as POST /api/log
    participant DB as Supabase Postgres
    participant AI as Anthropic API

    Client->>API: { run log } + Bearer token
    API->>DB: getUser(token) via admin client
    DB-->>API: user_id
    API->>DB: INSERT run_logs
    API->>DB: SELECT profile + last 14 run_logs
    DB-->>API: profile + logs
    API->>AI: versioned prompt (profile + logs + calibration context)
    AI-->>API: { weeklyPlan[], reasoning }
    API->>API: Zod validation
    API->>DB: UPDATE training_plans (deactivate old)
    API->>DB: INSERT training_plans (new active plan)
    API-->>Client: { savedLog, plan, remainingGenerationsToday }
```

---

## Race Prediction Pipeline

```mermaid
sequenceDiagram
    participant Client
    participant API as POST /api/predict
    participant VDOT as lib/vdot.ts (math)
    participant DB as Supabase Postgres
    participant AI as Anthropic API

    Client->>API: { feelingLevel, feelingNote? } + Bearer token
    API->>DB: getUser(token) via admin client
    DB-->>API: user_id
    API->>DB: SELECT profile + last 30 run_logs
    DB-->>API: profile + logs
    API->>VDOT: findBestReferenceRun(logs)
    VDOT-->>API: best run or null
    API->>VDOT: computeVDOT + applyFeelingAdjustment
    VDOT-->>API: adjustedVDOT
    API->>VDOT: predictRaceTime (5K / 10K / half)
    VDOT-->>API: times in minutes
    API->>VDOT: computeTrainingZones
    VDOT-->>API: pace ranges (E/M/T/I/R)
    API->>AI: lean prompt (numbers pre-computed — Claude writes reasoning only)
    AI-->>API: { confidence, reasoning }
    API->>DB: INSERT race_predictions
    API-->>Client: { vdot, predictions, trainingZones, confidence, reasoning }
```

**Key design decision:** VDOT math is computed deterministically in `lib/vdot.ts` using the Daniels & Gilbert (1979) formula. Claude is called only for the reasoning narrative and confidence assessment — it does not compute the numbers. This keeps predictions accurate, fast, and cheap.

---

## Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Next as Next.js (middleware)
    participant Supabase as Supabase Auth

    User->>Next: GET /dashboard (no session)
    Next->>Next: checks session cookie
    Next-->>User: redirect → /login

    User->>Next: POST email + password
    Next->>Supabase: signInWithPassword()
    Supabase-->>Next: session (access_token + refresh_token)
    Next-->>User: redirect → /dashboard (session cookie set)

    Note over User,Next: Subsequent requests
    User->>Next: GET /dashboard (session cookie present)
    Next->>Supabase: refreshSession() if near expiry
    Supabase-->>Next: fresh tokens
    Next-->>User: page rendered

    Note over User,Next: API calls
    User->>Next: POST /api/log (Bearer access_token)
    Next->>Supabase: adminClient.auth.getUser(token)
    Supabase-->>Next: user_id confirmed
    Next-->>User: 201 Created
```

Google OAuth uses the redirect flow: `/login` → Supabase OAuth redirect → `/auth/callback` (code exchange) → `/dashboard`.

Admin routes are protected by middleware: `/admin/*` requires `user.app_metadata.is_admin === true`, otherwise redirected to `/admin/login`.

---

## VDOT Formula Reference

VDOT (Daniels & Gilbert, 1979) is an effective VO₂max derived from a race performance:

```
v         = distance (m) / time (min)
VO₂(v)    = −4.60 + 0.182258v + 0.000104v²
%VO₂max(t) = 0.8 + 0.1894393·e^(−0.012778t) + 0.2989558·e^(−0.1932605t)
VDOT      = VO₂(v) / %VO₂max(t)
```

Training zones are derived by inverting `VO₂(v)` at target percentages (solving the quadratic). Race time prediction inverts the full VDOT equation via binary search.

| Zone       | % VO₂max | Purpose                              |
|------------|----------|--------------------------------------|
| Easy       | 59–74%   | Base aerobic volume, recovery        |
| Marathon   | 75–84%   | Race-day sustainable pace            |
| Threshold  | 83–88%   | Lactate threshold; comfortably hard  |
| Interval   | 95–100%  | VO₂max development; track repeats   |
| Repetition | 105–120% | Speed / neuromuscular economy        |

---

## Observability

Every API route is wrapped by `withMetrics()`, a higher-order function that fire-and-forgets a row into `request_metrics` after each request:

```
route · method · status_code · response_time · timestamp · error_message
```

The `/admin/metrics` page queries this table for:
- Hourly average response time (last 24h)
- Hourly error rate (last 24h)
