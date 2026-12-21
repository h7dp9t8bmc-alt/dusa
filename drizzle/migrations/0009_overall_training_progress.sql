CREATE FUNCTION public.overall_training_progress()
RETURNS TABLE (training_id uuid, started_at timestamptz, volume numeric, sets bigint, reps bigint, cardio_minutes numeric)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = public
AS $$
  WITH recent AS (
    SELECT t.id, t.started_at FROM public.trainings t
    WHERE t.user_id = (SELECT auth.uid()) AND t.finished_at IS NOT NULL
    ORDER BY t.started_at DESC, t.id DESC LIMIT 500
  )
  SELECT t.id, t.started_at,
    COALESCE(SUM(s.reps * s.weight) FILTER (WHERE s.duration_minutes IS NULL), 0)::numeric,
    COUNT(s.id) FILTER (WHERE s.duration_minutes IS NULL),
    COALESCE(SUM(s.reps) FILTER (WHERE s.duration_minutes IS NULL), 0)::bigint,
    COALESCE(SUM(s.duration_minutes), 0)::numeric
  FROM recent t LEFT JOIN public.training_sets s ON s.training_id = t.id AND s.user_id = (SELECT auth.uid())
  GROUP BY t.id, t.started_at ORDER BY t.started_at DESC, t.id DESC;
$$;
REVOKE ALL ON FUNCTION public.overall_training_progress() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.overall_training_progress() TO authenticated;