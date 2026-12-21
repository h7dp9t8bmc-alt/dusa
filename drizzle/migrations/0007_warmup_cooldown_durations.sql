ALTER TABLE public.plan_exercises ADD COLUMN duration_minutes numeric;
ALTER TABLE public.plan_exercises ADD CONSTRAINT plan_duration_valid CHECK (duration_minutes IS NULL OR (duration_minutes > 0 AND duration_minutes <= 600 AND superset_group IS NULL));
ALTER TABLE public.training_sets ADD COLUMN duration_minutes numeric;
ALTER TABLE public.training_sets ADD CONSTRAINT training_duration_valid CHECK (duration_minutes IS NULL OR (duration_minutes > 0 AND duration_minutes <= 600 AND reps = 0 AND weight = 0));
CREATE OR REPLACE FUNCTION public.import_training_plan(document jsonb)
 RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path TO 'public' AS $function$
DECLARE
 owner_id uuid := auth.uid(); new_plan_id uuid; exercise_id_value uuid; item jsonb; item_position integer := 0; groups jsonb := '{}'::jsonb; group_id uuid; duration_value numeric;
BEGIN
 IF owner_id IS NULL THEN RAISE EXCEPTION 'Sign in to import a plan'; END IF;
 IF document->>'version' IS DISTINCT FROM '1' OR jsonb_typeof(document->'name') IS DISTINCT FROM 'string' OR length(btrim(document->>'name')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(document->'exercises') IS DISTINCT FROM 'array' OR octet_length(document::text) > 100000 THEN RAISE EXCEPTION 'Invalid plan document'; END IF;
 IF jsonb_array_length(document->'exercises') > 100 THEN RAISE EXCEPTION 'Too many exercises'; END IF;
 INSERT INTO public.plans(name,user_id) VALUES (btrim(document->>'name'),owner_id) RETURNING id INTO new_plan_id;
 FOR item IN SELECT value FROM jsonb_array_elements(document->'exercises') LOOP
  IF jsonb_typeof(item->'name') IS DISTINCT FROM 'string' OR length(btrim(item->>'name')) NOT BETWEEN 1 AND 200 OR jsonb_typeof(item->'sets') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'reps') IS DISTINCT FROM 'number' OR jsonb_typeof(item->'weight') IS DISTINCT FROM 'number' OR (item ? 'superset' AND jsonb_typeof(item->'superset') IS DISTINCT FROM 'number') THEN RAISE EXCEPTION 'Invalid exercise'; END IF;
  IF (item->>'sets')::numeric NOT BETWEEN 1 AND 100 OR (item->>'sets')::numeric <> trunc((item->>'sets')::numeric) OR (item->>'reps')::numeric NOT BETWEEN 1 AND 10000 OR (item->>'reps')::numeric <> trunc((item->>'reps')::numeric) OR (item->>'weight')::numeric NOT BETWEEN 0 AND 100000 THEN RAISE EXCEPTION 'Invalid exercise targets'; END IF;
  duration_value := NULL;
  IF item ? 'duration_minutes' THEN
   IF jsonb_typeof(item->'duration_minutes') IS DISTINCT FROM 'number' OR item ? 'superset' THEN RAISE EXCEPTION 'Invalid duration'; END IF;
   duration_value := (item->>'duration_minutes')::numeric;
   IF duration_value <= 0 OR duration_value > 600 THEN RAISE EXCEPTION 'Invalid duration'; END IF;
  END IF;
  group_id := NULL;
  IF item ? 'superset' THEN
   IF groups ? (item->>'superset') THEN group_id := (groups->>(item->>'superset'))::uuid;
   ELSE group_id := gen_random_uuid(); groups := groups || jsonb_build_object(item->>'superset',group_id::text); END IF;
  END IF;
  SELECT id INTO exercise_id_value FROM public.exercises WHERE user_id=owner_id AND lower(name)=lower(btrim(item->>'name')) ORDER BY created_at,id LIMIT 1;
  IF exercise_id_value IS NULL THEN INSERT INTO public.exercises(name,user_id) VALUES (btrim(item->>'name'),owner_id) RETURNING id INTO exercise_id_value; END IF;
  INSERT INTO public.plan_exercises(plan_id,exercise_id,user_id,position,target_sets,target_reps,target_weight,superset_group,duration_minutes) VALUES(new_plan_id,exercise_id_value,owner_id,item_position,(item->>'sets')::numeric::integer,(item->>'reps')::numeric::integer,(item->>'weight')::numeric,group_id,duration_value);
  item_position := item_position+1;
 END LOOP;
 RETURN new_plan_id;
END;
$function$;