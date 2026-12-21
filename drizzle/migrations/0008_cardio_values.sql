ALTER TABLE public.training_sets
  ADD COLUMN distance_km numeric(7,2),
  ADD COLUMN avg_heart_rate integer,
  ADD COLUMN avg_watts integer,
  ADD COLUMN cardio_zone text;
ALTER TABLE public.training_sets
  ADD CONSTRAINT training_sets_distance_km_check CHECK (distance_km IS NULL OR (duration_minutes IS NOT NULL AND distance_km > 0 AND distance_km <= 1000)),
  ADD CONSTRAINT training_sets_avg_heart_rate_check CHECK (avg_heart_rate IS NULL OR (duration_minutes IS NOT NULL AND avg_heart_rate BETWEEN 30 AND 250)),
  ADD CONSTRAINT training_sets_avg_watts_check CHECK (avg_watts IS NULL OR (duration_minutes IS NOT NULL AND avg_watts BETWEEN 1 AND 2500)),
  ADD CONSTRAINT training_sets_cardio_zone_check CHECK (cardio_zone IS NULL OR (duration_minutes IS NOT NULL AND cardio_zone IN ('ga1','ga2','interval','hiit')));