-- request_metrics: one row per API request, written by the server via service role.
-- RLS is enabled with no user-facing policies — only the service role can access this table.
CREATE TABLE public.request_metrics (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  route         text NOT NULL,
  method        text NOT NULL CHECK (method IN ('GET', 'POST', 'PUT', 'PATCH', 'DELETE')),
  status_code   integer NOT NULL CHECK (status_code >= 100 AND status_code < 600),
  response_time integer NOT NULL CHECK (response_time >= 0), -- milliseconds
  timestamp     timestamptz NOT NULL DEFAULT now(),
  error_message text
);

CREATE INDEX request_metrics_timestamp_idx ON public.request_metrics (timestamp DESC);
CREATE INDEX request_metrics_route_idx     ON public.request_metrics (route, timestamp DESC);

ALTER TABLE public.request_metrics ENABLE ROW LEVEL SECURITY;
-- No GRANT to authenticated/anon — this table is internal, service-role only.

