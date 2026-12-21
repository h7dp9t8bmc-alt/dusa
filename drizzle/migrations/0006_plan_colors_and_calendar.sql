ALTER TABLE public.plans ADD COLUMN color text NOT NULL DEFAULT 'lime'
  CHECK (color IN ('lime', 'orange', 'blue', 'yellow', 'pink', 'teal', 'violet', 'red'));

UPDATE public.plans p SET color = (ARRAY['lime', 'orange', 'blue', 'yellow', 'pink', 'teal', 'violet', 'red'])[((n.rn - 1) % 8) + 1]
FROM (SELECT id, row_number() OVER (PARTITION BY user_id ORDER BY created_at, id) AS rn FROM public.plans) n
WHERE n.id = p.id;

CREATE TABLE public.plan_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  day date NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, day, plan_id)
);
CREATE INDEX plan_days_plan_idx ON public.plan_days (plan_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plan_days TO authenticated;
GRANT ALL ON public.plan_days TO service_role;
ALTER TABLE public.plan_days ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plan_days" ON public.plan_days FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND plan_id IN (SELECT id FROM public.plans WHERE user_id = (SELECT auth.uid())));