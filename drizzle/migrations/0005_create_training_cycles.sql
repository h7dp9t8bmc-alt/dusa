CREATE TABLE public.training_cycles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  start_date date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX training_cycles_user_start_idx ON public.training_cycles (user_id, start_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_cycles TO authenticated;
GRANT ALL ON public.training_cycles TO service_role;
ALTER TABLE public.training_cycles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own training_cycles" ON public.training_cycles FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));

CREATE TABLE public.cycle_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cycle_id uuid NOT NULL REFERENCES public.training_cycles(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  position integer NOT NULL CHECK (position >= 0),
  goal text NOT NULL CHECK (goal IN ('max_strength', 'hypertrophy', 'strength_endurance')),
  weeks integer NOT NULL CHECK (weeks BETWEEN 4 AND 8),
  deload_every integer NOT NULL CHECK (deload_every IN (4, 5)),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (deload_every <= weeks)
);
CREATE INDEX cycle_phases_cycle_position_idx ON public.cycle_phases (cycle_id, position);
CREATE INDEX cycle_phases_user_idx ON public.cycle_phases (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.cycle_phases TO authenticated;
GRANT ALL ON public.cycle_phases TO service_role;
ALTER TABLE public.cycle_phases ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own cycle_phases" ON public.cycle_phases FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND cycle_id IN (SELECT id FROM public.training_cycles WHERE user_id = (SELECT auth.uid())));