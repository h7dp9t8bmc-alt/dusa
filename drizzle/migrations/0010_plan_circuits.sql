CREATE TABLE public.plan_circuits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  plan_id uuid NOT NULL REFERENCES public.plans(id) ON DELETE CASCADE,
  rounds integer NOT NULL DEFAULT 3 CHECK (rounds BETWEEN 1 AND 50),
  round_rest_seconds integer NOT NULL DEFAULT 60 CHECK (round_rest_seconds BETWEEN 0 AND 3600),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
  UNIQUE (id, plan_id)
);
CREATE INDEX plan_circuits_plan_idx ON public.plan_circuits (plan_id, created_at);
CREATE INDEX plan_circuits_user_idx ON public.plan_circuits (user_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.plan_circuits TO authenticated;
GRANT ALL ON public.plan_circuits TO service_role;
ALTER TABLE public.plan_circuits ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own plan_circuits" ON public.plan_circuits FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()) AND plan_id IN (SELECT id FROM public.plans WHERE user_id = (SELECT auth.uid())));

ALTER TABLE public.plan_exercises
  ADD COLUMN circuit_id uuid,
  ADD COLUMN work_seconds integer CHECK (work_seconds IS NULL OR work_seconds BETWEEN 5 AND 3600),
  ADD COLUMN rest_seconds integer CHECK (rest_seconds IS NULL OR rest_seconds BETWEEN 0 AND 3600);
ALTER TABLE public.plan_exercises
  ADD CONSTRAINT plan_exercises_circuit_fkey FOREIGN KEY (circuit_id, plan_id)
    REFERENCES public.plan_circuits(id, plan_id) ON DELETE SET NULL (circuit_id),
  ADD CONSTRAINT plan_circuit_station_valid CHECK (circuit_id IS NULL OR (superset_group IS NULL AND work_seconds IS NOT NULL AND rest_seconds IS NOT NULL));
CREATE INDEX plan_exercises_circuit_idx ON public.plan_exercises (circuit_id, plan_id);

CREATE OR REPLACE FUNCTION public.import_training_plan(document jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $function$
DECLARE
 owner_id uuid := auth.uid(); new_plan_id uuid; exercise_id_value uuid; item jsonb; item_position integer := 0; groups jsonb := '{}'::jsonb; group_id uuid; duration_value numeric;
 circuit jsonb; circuit_ids uuid[] := '{}'; circuit_id_value uuid; work_value integer; rest_value integer;
BEGIN
 IF owner_id IS NULL THEN RAISE EXCEPTION 'Sign in to import a plan'; END IF;
 IF document->>'version' IS DISTINCT FROM '1' OR jsonb_typeof(document->'name') IS DISTINCT FROM 'string' OR length(btrim(document->>'name')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(document->'exercises') IS DISTINCT FROM 'array' OR octet_length(document::text) > 100000 THEN RAISE EXCEPTION 'Invalid plan document'; END IF;
 IF jsonb_array_length(document->'exercises') > 100 THEN RAISE EXCEPTION 'Too many exercises'; END IF;
 INSERT INTO public.plans(name,user_id) VALUES (btrim(document->>'name'),owner_id) RETURNING id INTO new_plan_id;
 IF document ? 'circuits' THEN
  IF jsonb_typeof(document->'circuits') IS DISTINCT FROM 'array' OR jsonb_array_length(document->'circuits') > 20 THEN RAISE EXCEPTION 'Invalid circuits'; END IF;
  FOR circuit IN SELECT c.value FROM jsonb_array_elements(document->'circuits') WITH ORDINALITY AS c(value, n) ORDER BY c.n LOOP
   IF jsonb_typeof(circuit->'rounds') IS DISTINCT FROM 'number' OR jsonb_typeof(circuit->'round_rest_seconds') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Invalid circuit'; END IF;
   IF (circuit->>'rounds')::numeric NOT BETWEEN 1 AND 50 OR (circuit->>'rounds')::numeric <> trunc((circuit->>'rounds')::numeric)
    OR (circuit->>'round_rest_seconds')::numeric NOT BETWEEN 0 AND 3600 OR (circuit->>'round_rest_seconds')::numeric <> trunc((circuit->>'round_rest_seconds')::numeric) THEN RAISE EXCEPTION 'Invalid circuit'; END IF;
   INSERT INTO public.plan_circuits(plan_id,user_id,rounds,round_rest_seconds) VALUES (new_plan_id,owner_id,(circuit->>'rounds')::numeric::integer,(circuit->>'round_rest_seconds')::numeric::integer) RETURNING id INTO circuit_id_value;
   circuit_ids := circuit_ids || circuit_id_value;
  END LOOP;
 END IF;
 FOR item IN SELECT e.value FROM jsonb_array_elements(document->'exercises') WITH ORDINALITY AS e(value, n) ORDER BY e.n LOOP
  IF jsonb_typeof(item->'name') IS DISTINCT FROM 'string' OR length(btrim(item->>'name')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(item->'sets') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'reps') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'weight') IS DISTINCT FROM 'number' OR (item ? 'superset' AND jsonb_typeof(item->'superset') IS DISTINCT FROM 'number') THEN RAISE EXCEPTION 'Invalid exercise'; END IF;
  IF (item->>'sets')::numeric NOT BETWEEN 1 AND 100 OR (item->>'sets')::numeric <> trunc((item->>'sets')::numeric) OR (item->>'reps')::numeric NOT BETWEEN 1 AND 10000 OR (item->>'reps')::numeric <> trunc((item->>'reps')::numeric) OR (item->>'weight')::numeric NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION 'Invalid exercise targets'; END IF;
  duration_value := NULL;
  IF item ? 'duration_minutes' THEN
   IF jsonb_typeof(item->'duration_minutes') IS DISTINCT FROM 'number' OR item ? 'superset' THEN RAISE EXCEPTION 'Invalid duration'; END IF;
   duration_value := (item->>'duration_minutes')::numeric;
   IF duration_value <= 0 OR duration_value > 600 THEN RAISE EXCEPTION 'Invalid duration'; END IF;
  END IF;
  circuit_id_value := NULL; work_value := NULL; rest_value := NULL;
  IF item ? 'circuit' THEN
   IF item ? 'superset' OR jsonb_typeof(item->'circuit') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'work_seconds') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'rest_seconds') IS DISTINCT FROM 'number' THEN RAISE EXCEPTION 'Invalid circuit station'; END IF;
   IF (item->>'circuit')::numeric <> trunc((item->>'circuit')::numeric) OR (item->>'circuit')::numeric NOT BETWEEN 0 AND coalesce(array_length(circuit_ids,1),0) - 1
    OR (item->>'work_seconds')::numeric NOT BETWEEN 5 AND 3600 OR (item->>'work_seconds')::numeric <> trunc((item->>'work_seconds')::numeric)
    OR (item->>'rest_seconds')::numeric NOT BETWEEN 0 AND 3600 OR (item->>'rest_seconds')::numeric <> trunc((item->>'rest_seconds')::numeric) THEN RAISE EXCEPTION 'Invalid circuit station'; END IF;
   circuit_id_value := circuit_ids[(item->>'circuit')::numeric::integer + 1];
   work_value := (item->>'work_seconds')::numeric::integer;
   rest_value := (item->>'rest_seconds')::numeric::integer;
  END IF;
  group_id := NULL;
  IF item ? 'superset' THEN
   IF groups ? (item->>'superset') THEN group_id := (groups->>(item->>'superset'))::uuid;
   ELSE group_id := gen_random_uuid(); groups := groups || jsonb_build_object(item->>'superset',group_id::text); END IF;
  END IF;
  SELECT id INTO exercise_id_value FROM public.exercises WHERE user_id=owner_id AND lower(name)=lower(btrim(item->>'name')) ORDER BY created_at,id LIMIT 1;
  IF exercise_id_value IS NULL THEN INSERT INTO public.exercises(name,user_id) VALUES (btrim(item->>'name'),owner_id) RETURNING id INTO exercise_id_value; END IF;
  INSERT INTO public.plan_exercises(plan_id,exercise_id,user_id,position,target_sets,target_reps,target_weight,superset_group,duration_minutes,circuit_id,work_seconds,rest_seconds) VALUES(new_plan_id,exercise_id_value,owner_id,item_position,(item->>'sets')::numeric::integer,(item->>'reps')::numeric::integer,(item->>'weight')::numeric,group_id,duration_value,circuit_id_value,work_value,rest_value);
  item_position := item_position+1;
 END LOOP;
 RETURN new_plan_id;
END;
$function$;
REVOKE ALL ON FUNCTION public.import_training_plan(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.import_training_plan(jsonb) TO authenticated;