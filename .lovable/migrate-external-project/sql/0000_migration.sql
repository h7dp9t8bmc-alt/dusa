CREATE TABLE public.exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX exercises_user_idx ON public.exercises (user_id, name);

CREATE TABLE public.plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX plans_user_idx ON public.plans (user_id, created_at desc);

CREATE TABLE public.plan_exercises (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  position integer NOT NULL DEFAULT 0,
  target_sets integer NOT NULL DEFAULT 3,
  target_reps integer NOT NULL DEFAULT 10,
  target_weight numeric NOT NULL DEFAULT 0
);
CREATE INDEX plan_exercises_plan_idx ON public.plan_exercises (plan_id, position);
CREATE INDEX plan_exercises_exercise_idx ON public.plan_exercises (exercise_id);
CREATE INDEX plan_exercises_user_idx ON public.plan_exercises (user_id);

CREATE TABLE public.trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid REFERENCES public.plans(id) ON DELETE SET NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX trainings_user_idx ON public.trainings (user_id, started_at desc);
CREATE INDEX trainings_plan_idx ON public.trainings (plan_id);

CREATE TABLE public.training_sets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  training_id uuid NOT NULL REFERENCES public.trainings(id) ON DELETE CASCADE,
  exercise_id uuid NOT NULL REFERENCES public.exercises(id) ON DELETE CASCADE,
  set_number integer NOT NULL,
  reps integer NOT NULL DEFAULT 0,
  weight numeric NOT NULL DEFAULT 0,
  completed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX training_sets_training_idx ON public.training_sets (training_id);
CREATE INDEX training_sets_exercise_idx ON public.training_sets (exercise_id, completed_at desc);
CREATE INDEX training_sets_user_idx ON public.training_sets (user_id, completed_at desc);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.exercises, public.plans, public.plan_exercises, public.trainings, public.training_sets TO authenticated;
GRANT ALL ON public.exercises, public.plans, public.plan_exercises, public.trainings, public.training_sets TO service_role;

ALTER TABLE public.exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plan_exercises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trainings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_sets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own exercises" ON public.exercises FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own plans" ON public.plans FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own plan_exercises" ON public.plan_exercises FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own trainings" ON public.trainings FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "own training_sets" ON public.training_sets FOR ALL TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));