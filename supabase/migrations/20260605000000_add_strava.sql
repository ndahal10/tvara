-- strava_connections: one row per user who has connected their Strava account.
-- Tokens are server-only — no authenticated role grants so they cannot be read
-- client-side even if another RLS policy is misconfigured elsewhere.
CREATE TABLE public.strava_connections (
  user_id       uuid    PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  athlete_id    bigint  NOT NULL UNIQUE,
  access_token  text    NOT NULL,
  refresh_token text    NOT NULL,
  expires_at    bigint  NOT NULL, -- Unix timestamp seconds
  last_synced_at timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.strava_connections ENABLE ROW LEVEL SECURITY;
-- No authenticated-role policies — admin service role only.

-- strava_activity_id on run_logs enables deduplication across syncs.
-- NULL is allowed (manually entered runs have no Strava ID).
-- Postgres UNIQUE ignores NULLs, so manual runs never conflict.
ALTER TABLE public.run_logs ADD COLUMN strava_activity_id bigint UNIQUE;
