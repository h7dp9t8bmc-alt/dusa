import { supabase } from "@/integrations/supabase/client";

export type Exercise = { id: string; name: string };
export type Plan = { id: string; name: string; created_at: string };
export type PlanExercise = {
  id: string;
  plan_id: string;
  exercise_id: string;
  position: number;
  target_sets: number;
  target_reps: number;
  target_weight: number;
  superset_group: string | null;
  exercises: { name: string } | null;
};
export type Training = {
  id: string;
  plan_id: string | null;
  started_at: string;
  finished_at: string | null;
};

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const keys = {
  exercises: ["exercises"] as const,
  plans: ["plans"] as const,
  plan: (id: string) => ["plan", id] as const,
  training: (id: string) => ["training", id] as const,
  trainingSets: (id: string) => ["training-sets", id] as const,
  exerciseHistory: (id: string) => ["exercise-history", id] as const,
  openTraining: ["open-training"] as const,
  stats: ["stats"] as const,
};

export async function listExercises(): Promise<Exercise[]> {
  return check(await supabase.from("exercises").select("id,name").order("name"));
}

export async function createExercise(name: string): Promise<Exercise> {
  return check(await supabase.from("exercises").insert({ name }).select("id,name").single());
}

export async function listPlans(): Promise<Plan[]> {
  return check(
    await supabase.from("plans").select("id,name,created_at").order("created_at", { ascending: false }),
  );
}

export async function getPlan(id: string): Promise<{ plan: Plan; items: PlanExercise[] }> {
  const plan = check(await supabase.from("plans").select("id,name,created_at").eq("id", id).single()) as Plan;
  const items = check(
    await supabase
      .from("plan_exercises")
      .select("id,plan_id,exercise_id,position,target_sets,target_reps,target_weight,superset_group,exercises(name)")
      .eq("plan_id", id)
      .order("position"),
  ) as PlanExercise[];
  return { plan, items };
}

export async function createPlan(name: string): Promise<Plan> {
  return check(await supabase.from("plans").insert({ name }).select("id,name,created_at").single());
}

export async function startTraining(): Promise<Training> {
  return check(
    await supabase.from("trainings").insert({}).select("id,plan_id,started_at,finished_at").single(),
  );
}

export async function getTraining(id: string): Promise<Training> {
  return check(
    await supabase.from("trainings").select("id,plan_id,started_at,finished_at").eq("id", id).single(),
  );
}

export async function getOpenTraining(): Promise<Training | null> {
  return check(
    await supabase
      .from("trainings")
      .select("id,plan_id,started_at,finished_at")
      .is("finished_at", null)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  );
}

export async function listTrainingSets(trainingId: string) {
  return check(
    await supabase
      .from("training_sets")
      .select("id,training_id,exercise_id,set_number,reps,weight,completed_at")
      .eq("training_id", trainingId)
      .order("set_number"),
  );
}

export async function exerciseHistory(exerciseId: string) {
  return check(
    await supabase
      .from("training_sets")
      .select("id,training_id,exercise_id,set_number,reps,weight,completed_at")
      .eq("exercise_id", exerciseId)
      .order("completed_at", { ascending: false })
      .limit(100),
  );
}
