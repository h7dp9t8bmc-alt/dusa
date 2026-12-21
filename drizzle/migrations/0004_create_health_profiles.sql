CREATE TABLE public.health_profiles (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  weight_kg numeric CHECK (weight_kg IS NULL OR (weight_kg >= 20 AND weight_kg <= 400)),
  diagnoses text NOT NULL DEFAULT '' CHECK (length(diagnoses) <= 2000),
  complaints text NOT NULL DEFAULT '' CHECK (length(complaints) <= 2000),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.health_profiles TO authenticated;
GRANT ALL ON public.health_profiles TO service_role;
ALTER TABLE public.health_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own health_profiles" ON public.health_profiles FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid())) WITH CHECK (user_id = (SELECT auth.uid()));