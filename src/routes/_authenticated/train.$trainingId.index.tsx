import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Check, ChevronRight, Flag, Plus, Search, Zap } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createExercise, getPlan, getTraining, keys, listExercises, listPlanDays, listPlans, listTrainingSets } from "@/lib/db";
import { formatDateTime, planBlocks } from "@/lib/workout";
import { AppHeader, BottomBar, Screen } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/button";
import { CycleBanner, useCycleWeek } from "@/components/app/CycleBanner";
import { deloadMinWeight, deloadSets } from "@/lib/cycles";
import { isoDay, planColorValue, toPlanColor } from "@/lib/calendar";
import { cardioEntry, exerciseLabel } from "@/lib/exercise-catalog";

export const Route = createFileRoute("/_authenticated/train/$trainingId/")({
  validateSearch: (s: Record<string, unknown>): { choose?: boolean } =>
    s["choose"] === true || s["choose"] === "true" ? { choose: true } : {},
  head: () => ({
    meta: [
      { title: "Training — RepLog" },
      { name: "description", content: "Choose exercises for your training." },
      { property: "og:title", content: "Training — RepLog" },
      { property: "og:description", content: "Choose exercises for your training." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TrainingPage,
});

function TrainingPage() {
  const { t } = usePreferences();
  const { trainingId } = Route.useParams();
  const { choose } = Route.useSearch();
  const training = useQuery({ queryKey: keys.training(trainingId), queryFn: () => getTraining(trainingId) });

  if (training.isLoading) return <Screen><AppHeader title={t("Training")} back={{ to: "/home" }} /><p className="text-muted-foreground">{t("Loading…")}</p></Screen>;
  if (training.error || !training.data) return <Screen><AppHeader title={t("Training")} back={{ to: "/home" }} /><p>{t("Training not found.")}</p></Screen>;

  return choose ? <ChoosePlan trainingId={trainingId} /> : <ExerciseSelect trainingId={trainingId} planId={training.data.plan_id} startedAt={training.data.started_at} />;
}

function ChoosePlan({ trainingId }: { trainingId: string }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const plans = useQuery({ queryKey: keys.plans, queryFn: listPlans });
  const today = isoDay(new Date());
  const planned = useQuery({ queryKey: keys.planDays(today, today), queryFn: () => listPlanDays(today, today) });
  const plannedIds = new Set(planned.data?.map((d) => d.plan_id));
  // Plans the calendar holds for today come first.
  const ordered = [...(plans.data ?? [])].sort((a, b) => Number(plannedIds.has(b.id)) - Number(plannedIds.has(a.id)));
  const pick = useMutation({
    mutationFn: async (planId: string | null) => {
      const { error } = await supabase.from("trainings").update({ plan_id: planId }).eq("id", trainingId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.training(trainingId) });
      navigate({ to: "/train/$trainingId", params: { trainingId }, replace: true });
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <Screen>
      <AppHeader title={t("New training")} back={{ to: "/home" }} />
      <button
        onClick={() => pick.mutate(null)}
        className="mb-6 flex w-full items-center gap-4 rounded-3xl bg-primary p-5 text-left text-primary-foreground"
      >
        <Zap className="h-8 w-8 shrink-0" />
        <div>
          <div className="font-display text-3xl font-extrabold uppercase">{t("Free training")}</div>
          <div className="text-sm opacity-80">{t("Pick exercises as you go")}</div>
        </div>
      </button>
      <h2 className="mb-3 text-xl font-bold uppercase text-muted-foreground">{t("Or choose a plan")}</h2>
      {plans.data?.length === 0 ? (
        <p className="rounded-2xl bg-card p-4 text-muted-foreground">{t("No plans yet. Create one under Plan training.")}</p>
      ) : null}
      <ul className="flex flex-col gap-3">
        {ordered.map((p) => (
          <li key={p.id}>
            <button
              onClick={() => pick.mutate(p.id)}
              className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-card p-4 text-left"
            >
              <span className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                <span aria-hidden className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: planColorValue[toPlanColor(p.color)] }} />
                <span className="min-w-0">
                  <span className="block truncate font-display text-2xl font-bold uppercase">{p.name}</span>
                  {plannedIds.has(p.id) ? <span className="block text-sm font-semibold text-primary">{t("Planned for today")}</span> : null}
                </span>
              </span>
              <ChevronRight className="h-6 w-6 shrink-0 text-muted-foreground" />
            </button>
          </li>
        ))}
      </ul>
    </Screen>
  );
}

function ExerciseSelect({ trainingId, planId, startedAt }: { trainingId: string; planId: string | null; startedAt: string }) {
  const { t, preferences } = usePreferences();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const deload = useCycleWeek().active?.week.deload ?? false;
  const targetSets = (planned: number) => deload ? deloadSets(planned) : planned;
  const targetWeight = (planned: number) => deload ? deloadMinWeight(Number(planned)) : planned;
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const plan = useQuery({ queryKey: keys.plan(planId ?? ""), queryFn: () => getPlan(planId ?? ""), enabled: !!planId });
  const sets = useQuery({ queryKey: keys.trainingSets(trainingId), queryFn: () => listTrainingSets(trainingId) });

  const doneCount = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of (sets.data ?? []).filter((set) => !set.circuit_id)) m.set(s.exercise_id, (m.get(s.exercise_id) ?? 0) + 1);
    return m;
  }, [sets.data]);

  const planIds = new Set(plan.data?.items.map((i) => i.exercise_id));
  const filter = (name: string) => name.toLowerCase().includes(q.trim().toLowerCase());
  const others = (exercises.data ?? []).filter((e) => !planIds.has(e.id) && filter(e.name));
  const planItems = planBlocks(plan.data?.items ?? []).filter((block) => block.kind === "single"
    ? filter(block.item.exercises?.name ?? "") : block.items.some((item) => filter(item.exercises?.name ?? "")));

  const add = useMutation({
    mutationFn: (name: string) => createExercise(name),
    onSuccess: (ex) => {
      qc.invalidateQueries({ queryKey: keys.exercises });
      setQ("");
      navigate({ to: "/train/$trainingId/exercise/$exerciseId", params: { trainingId, exerciseId: ex.id } });
    },
    onError: (e) => toast.error(e.message),
  });

  const finish = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("trainings").update({ finished_at: new Date().toISOString() }).eq("id", trainingId);
      if (error) throw new Error(error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries();
      toast.success(t("Training finished. Great work!"));
      navigate({ to: "/home", replace: true });
    },
    onError: (e) => toast.error(e.message),
  });

  const exactExists = (exercises.data ?? []).some((e) => e.name.toLowerCase() === q.trim().toLowerCase());

  const row = (id: string, name: string, sub?: string) => {
    const n = doneCount.get(id) ?? 0;
    return (
      <li key={id}>
        <button
          onClick={() => navigate({ to: "/train/$trainingId/exercise/$exerciseId", params: { trainingId, exerciseId: id } })}
          className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl p-4 text-left ${n ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}
        >
          <div className="min-w-0">
            <div className="truncate text-lg font-semibold">{exerciseLabel(name, preferences.language)}</div>
            {sub ? <div className="text-sm text-muted-foreground">{sub}</div> : null}
          </div>
          {n ? (
            <span className="flex items-center gap-1 text-sm font-bold text-primary"><Check className="h-5 w-5" />{cardioEntry(name) ? t("Done") : `${n} ${t("sets")}`}</span>
          ) : (
            <ChevronRight className="h-6 w-6 text-muted-foreground" />
          )}
        </button>
      </li>
    );
  };

  return (
    <Screen>
      <AppHeader title={plan.data?.plan.name ?? t("Free training")} back={{ to: "/home" }} />
      <p className="mb-4 text-sm text-muted-foreground">{t("Started")} {formatDateTime(startedAt)}</p>
      <CycleBanner />
      {planItems.length ? (
        <>
          <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{t("From plan")}</h2>
          {deload ? <p className="mb-2 text-sm text-accent">{t("Sets and weight reduced for the deload week")}</p> : null}
          <ul className="mb-6 flex flex-col gap-2">
            {planItems.map((block) => {
              if (block.kind === "single") {
                const i = block.item;
                return row(i.exercise_id, i.exercises?.name ?? "", i.duration_minutes ? `${i.duration_minutes} min` : `${targetSets(i.target_sets)} × ${i.target_reps} @ ${targetWeight(i.target_weight)} kg`);
              }
              if (block.kind === "circuit") {
                const circuit = plan.data?.circuits.find((c) => c.id === block.group);
                const complete = block.items.every((item) => (sets.data ?? []).filter((set) => set.circuit_id === block.group && set.exercise_id === item.exercise_id).length >= (deload ? deloadSets(circuit?.rounds ?? 3) : circuit?.rounds ?? 3));
                return <li key={block.group}><Button variant="ghost" onClick={() => navigate({ to: "/train/$trainingId/circuit/$circuitId", params: { trainingId, circuitId: block.group } })} className={`h-auto w-full justify-between gap-3 whitespace-normal rounded-2xl p-4 text-left ${complete ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}><span className="min-w-0 flex-1"><span className="block text-lg font-bold text-primary">{t("Circuit")} {(plan.data?.circuits.findIndex((c) => c.id === block.group) ?? 0) + 1} · {deload ? deloadSets(circuit?.rounds ?? 3) : circuit?.rounds} {t("Rounds")}</span><span className="block break-words text-sm text-muted-foreground">{block.items.map((item) => exerciseLabel(item.exercises?.name ?? "", preferences.language)).join(" · ")}</span></span>{complete ? <Check /> : <ChevronRight />}</Button></li>;
              }
              const counts = block.items.map((item) => doneCount.get(item.exercise_id) ?? 0);
              const complete = block.items.every((item, index) => (counts[index] ?? 0) >= targetSets(item.target_sets));
              return <li key={block.group}>
                <Button variant="ghost" onClick={() => navigate({ to: "/train/$trainingId/superset/$groupId", params: { trainingId, groupId: block.group } })}
                  className={`h-auto w-full justify-between gap-3 whitespace-normal rounded-lg p-4 text-left ${complete ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}>
                  <div className="min-w-0 flex-1">
                    <p className="mb-2 text-xs font-bold uppercase text-primary">{t("Superset")}</p>
                    {block.items.map((item, index) => <div key={item.id} className={index ? "mt-3" : ""}>
                      <p className="break-words text-lg font-semibold">{index === 0 ? "A" : "B"} · {item.exercises?.name}</p>
                      <p className="text-sm text-muted-foreground">{targetSets(item.target_sets)} × {item.target_reps} @ {targetWeight(item.target_weight)} kg · {counts[index]} {t("done")}</p>
                    </div>)}
                  </div>
                  {complete ? <Check className="h-6 w-6 shrink-0 text-primary" /> : <ChevronRight className="h-6 w-6 shrink-0 text-muted-foreground" />}
                </Button>
              </li>;
            })}
          </ul>
        </>
      ) : null}

      <div className="relative mb-4">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("Search or add exercise")}
          aria-label={t("Search or add exercise")}
          className="h-14 w-full rounded-2xl border border-input bg-card pl-12 pr-4 text-lg outline-hidden focus:ring-2 focus:ring-ring"
        />
      </div>
      {q.trim() && !exactExists ? (
        <button
          onClick={() => add.mutate(q.trim())}
          disabled={add.isPending}
          className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-dashed border-primary p-4 text-left text-primary"
        >
          <Plus className="h-6 w-6 shrink-0" />
          <span className="truncate text-lg font-semibold">{t("Add new exercise")} “{q.trim()}”</span>
        </button>
      ) : null}

      <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{planItems.length ? t("Other exercises") : t("Exercises")}</h2>
      {exercises.data && exercises.data.length === 0 && !q ? (
        <p className="rounded-2xl bg-card p-4 text-muted-foreground">{t("No exercises yet. Type a name above to add your first one.")}</p>
      ) : null}
      <ul className="flex flex-col gap-2">{others.map((e) => row(e.id, e.name))}</ul>

      <BottomBar>
        <button
          onClick={() => finish.mutate()}
          disabled={finish.isPending}
          className="flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-bold uppercase tracking-wide text-accent-foreground disabled:opacity-60"
        >
          <Flag className="h-5 w-5" /> {t("Training finished")}
        </button>
      </BottomBar>
    </Screen>
  );
}
