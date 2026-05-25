CREATE TABLE race_predictions (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        uuid        NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL DEFAULT now(),
  feeling_level  smallint    NOT NULL CHECK (feeling_level BETWEEN 1 AND 5),
  feeling_note   text,
  vdot           real        NOT NULL,
  predictions    jsonb       NOT NULL,
  training_zones jsonb       NOT NULL,
  confidence     text        NOT NULL,
  reasoning      text        NOT NULL
);

CREATE INDEX race_predictions_user_created_idx
  ON race_predictions (user_id, created_at DESC);

ALTER TABLE race_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own predictions"
  ON race_predictions FOR SELECT
  USING (auth.uid() = user_id);
