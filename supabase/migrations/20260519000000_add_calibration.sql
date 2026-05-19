-- Add calibration prescription storage to profiles
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS calibration_prescription jsonb;

-- Tag run_logs rows that came from the calibration flow
ALTER TABLE run_logs
  ADD COLUMN IF NOT EXISTS is_calibration boolean NOT NULL DEFAULT false;
