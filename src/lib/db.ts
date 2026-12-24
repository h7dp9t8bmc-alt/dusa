import { supabase } from "@/integrations/supabase/client";
import { phaseSchema, type Phase } from "@/lib/cycles";
import type { PlanColor } from "@/lib/calendar";

export type Exercise = { id: string; name: string };
export type Plan = { id: string; name: string; created_at: string; color: string };
export type PlanCircuit = { id: string; plan_id: string; rounds: number; round_rest_seconds: number };
export type PlanExercise = {
  id: string;
  plan_id: string;
  exercise_id: string;
  position: number;
  target_sets: number;
  target_reps: number;
  target_weight: number;
  superset_group: string | null;
  circuit_id?: string | null;
  work_seconds?: number | null;
  rest_seconds?: number | null;
  duration_minutes?: number | null;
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
  cycles: ["cycles"] as const,
  planDaysAll: ["plan-days"] as const,
  planDays: (from: string, to: string) => ["plan-days", from, to] as const,
};

export async function listExercises(): Promise<Exercise[]> {
  return check(await supabase.from("exercises").select("id,name").order("name"));
}

export async function createExercise(name: string): Promise<Exercise> {
  return check(await supabase.from("exercises").insert({ name }).select("id,name").single());
}

export async function listPlans(): Promise<Plan[]> {
  return check(
    await supabase.from("plans").select("id,name,created_at,color").order("created_at", { ascending: false }),
  );
}

export async function getPlan(id: string): Promise<{ plan: Plan; items: PlanExercise[]; circuits: PlanCircuit[] }> {
  const plan = check(await supabase.from("plans").select("id,name,created_at,color").eq("id", id).single()) as Plan;
  const items = check(
    await supabase
      .from("plan_exercises")
      .select("id,plan_id,exercise_id,position,target_sets,target_reps,target_weight,superset_group,duration_minutes,circuit_id,work_seconds,rest_seconds,exercises(name)")
      .eq("plan_id", id)
      .order("position"),
  ) as PlanExercise[];
  const circuits = check(await supabase.from("plan_circuits").select("id,plan_id,rounds,round_rest_seconds").eq("plan_id", id).order("created_at").order("id"));
  return { plan, items, circuits };
}

export async function createPlan(name: string, color: PlanColor = "lime"): Promise<Plan> {
  return check(await supabase.from("plans").insert({ name, color }).select("id,name,created_at,color").single());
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
      .select("id,training_id,exercise_id,set_number,reps,weight,completed_at,duration_minutes,circuit_id,circuit_seconds")
      .eq("training_id", trainingId)
      .order("set_number"),
  );
}

export async function exerciseHistory(exerciseId: string) {
  return check(
    await supabase
      .from("training_sets")
      .select("id,training_id,exercise_id,set_number,reps,weight,completed_at,duration_minutes,distance_km,avg_heart_rate,avg_watts,cardio_zone,circuit_id,circuit_seconds")
      .eq("exercise_id", exerciseId)
      .order("completed_at", { ascending: false })
      .limit(100),
  );
}

export type CyclePhase = Phase & { id: string; position: number };
export type Cycle = { id: string; name: string; start_date: string; phases: CyclePhase[] };

/** All cycles of the account, newest start first, each with its phases in order. */
export async function listCycles(): Promise<Cycle[]> {
  const rows = check(
    await supabase
      .from("training_cycles")
      .select("id,name,start_date,cycle_phases(id,position,goal,weeks,deload_every)")
      .order("start_date", { ascending: false })
      .order("id"),
  );
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    start_date: row.start_date,
    phases: [...row.cycle_phases]
      .sort((a, b) => a.position - b.position)
      .flatMap((p) => {
        const parsed = phaseSchema.safeParse(p);
        return parsed.success ? [{ ...parsed.data, id: p.id, position: p.position }] : [];
      }),
  }));
}

export async function createCycle(input: { name: string; start_date: string }): Promise<{ id: string }> {
  return check(await supabase.from("training_cycles").insert(input).select("id").single());
}

export async function deleteCycle(id: string): Promise<void> {
  const { error } = await supabase.from("training_cycles").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function addCyclePhase(cycleId: string, position: number, phase: Phase): Promise<void> {
  const { error } = await supabase.from("cycle_phases").insert({ cycle_id: cycleId, position, ...phaseSchema.parse(phase) });
  if (error) throw new Error(error.message);
}

export async function deleteCyclePhase(id: string): Promise<void> {
  const { error } = await supabase.from("cycle_phases").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export type PlanDay = { id: string; plan_id: string; day: string };

/** Planned trainings between two days (YYYY-MM-DD, inclusive), oldest first. */
export async function listPlanDays(from: string, to: string): Promise<PlanDay[]> {
  return check(await supabase.from("plan_days").select("id,plan_id,day").gte("day", from).lte("day", to).order("day").order("id"));
}

/** Puts a plan on the given days; days that already hold this plan stay as they are. */
export async function addPlanDays(planId: string, days: string[]): Promise<void> {
  const { error } = await supabase.from("plan_days")
    .upsert(days.map((day) => ({ plan_id: planId, day })), { onConflict: "user_id,day,plan_id", ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

export async function deletePlanDay(id: string): Promise<void> {
  const { error } = await supabase.from("plan_days").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
