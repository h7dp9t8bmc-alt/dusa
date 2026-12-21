import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { exerciseHistory, getPlan, getTraining, keys, listExercises } from "@/lib/db";
import { lastEntry, formatDateTime, type SetRow } from "@/lib/workout";
import { AppHeader, BottomBar, Screen } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/button";
import { SetPicker } from "@/components/app/SetPicker";
import { useCycleWeek } from "@/components/app/CycleBanner";
import { deloadDraft } from "@/lib/cycles";
import { cardioEntry, exerciseLabel, parseMinutes } from "@/lib/exercise-catalog";

export const Route = createFileRoute("/_authenticated/train/$trainingId/exercise/$exerciseId")({
  head: () => ({ meta: [{ title: "Exercise — RepLog" }, { name: "description", content: "Log your sets." }, { property: "og:title", content: "Exercise — RepLog" }, { property: "og:description", content: "Log your sets." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ExercisePage,
});

type Local = { id?: string; reps: number; weight: number; done: boolean };

function ExercisePage() {
  const { t, preferences } = usePreferences();
  const { trainingId, exerciseId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const training = useQuery({ queryKey: keys.training(trainingId), queryFn: () => getTraining(trainingId) });
  const planId = training.data?.plan_id ?? null;
  const plan = useQuery({ queryKey: keys.plan(planId ?? ""), queryFn: () => getPlan(planId ?? ""), enabled: !!planId });
  const history = useQuery({ queryKey: keys.exerciseHistory(exerciseId), queryFn: () => exerciseHistory(exerciseId) });
  const cycle = useCycleWeek();
  const deload = cycle.active?.week.deload ?? false;
  const [sets, setSets] = useState<Local[] | null>(null);
  const [editing, setEditing] = useState<{ index: number; focus: "reps" | "weight" } | null>(null);
  const editingSet = editing ? sets?.[editing.index] : undefined;
  const name = exercises.data?.find((e) => e.id === exerciseId)?.name ?? t("Exercise");
  const planned = plan.data?.items.find((item) => item.exercise_id === exerciseId);
  const timed = !!cardioEntry(name) || !!planned?.duration_minutes;
  const rows = (history.data ?? []) as SetRow[] & { id: string }[];
  const last = lastEntry(rows, trainingId);

  useEffect(() => {
    if (timed || sets || !history.data || training.isLoading || cycle.loading || (planId && plan.isLoading)) return;
    const current = (history.data as (SetRow & { id: string })[]).filter((s) => s.training_id === trainingId).sort((a, b) => a.set_number - b.set_number);
    if (current.length) return setSets(current.map((s) => ({ id: s.id, reps: s.reps, weight: Number(s.weight), done: true })));
    const t = plan.data?.items.find((i) => i.exercise_id === exerciseId);
    // Deload week: the app reduces sets and weight itself, with or without a plan.
    const draft = cycle.deloadFrom ? deloadDraft(t ? { sets: t.target_sets, reps: t.target_reps, weight: Number(t.target_weight) } : null, last, cycle.deloadFrom) : null;
    if (draft) return setSets(draft.map((s) => ({ ...s, done: false })));
    if (last.length) return setSets(last.map((s) => ({ reps: s.reps, weight: Number(s.weight), done: false })));
    if (t) return setSets(Array.from({ length: t.target_sets }, () => ({ reps: t.target_reps, weight: Number(t.target_weight), done: false })));
    setSets([{ reps: 10, weight: 0, done: false }]);
  }, [timed, sets, history.data, training.isLoading, plan.isLoading, plan.data, planId, last, trainingId, exerciseId, cycle.loading, deload]);

  const update = (i: number, patch: Partial<Local>) => setSets((s) => s?.map((x, j) => (j === i ? { ...x, ...patch } : x)) ?? null);

  async function toggle(i: number) {
    const s = sets?.[i];
    if (!s) return;
    if (s.done && s.id) {
      const { error } = await supabase.from("training_sets").delete().eq("id", s.id);
      if (error) { toast.error(error.message); return; }
      const { id: _drop, ...rest } = s;
      setSets((all) => all?.map((x, j) => (j === i ? { ...rest, done: false } : x)) ?? null);
    } else {
      const { data, error } = await supabase.from("training_sets").insert({ training_id: trainingId, exercise_id: exerciseId, set_number: i + 1, reps: s.reps, weight: s.weight }).select("id").single();
      if (error) { toast.error(error.message); return; }
      update(i, { id: data.id, done: true });
    }
    qc.invalidateQueries({ queryKey: keys.trainingSets(trainingId) });
    qc.invalidateQueries({ queryKey: keys.exerciseHistory(exerciseId) });
  }

  if (timed) {
    if (!history.data || training.isLoading || (planId && plan.isLoading)) return <Screen><p>{t("Loading…")}</p></Screen>;
    return <TimedExercise key={`${trainingId}-${exerciseId}`} trainingId={trainingId} exerciseId={exerciseId} name={exerciseLabel(name, preferences.language)} plannedMinutes={Number(planned?.duration_minutes ?? 5)} history={history.data} />;
  }

  return (
    <Screen>
      <AppHeader title={name} back={{ to: "/train/$trainingId", params: { trainingId } }} />
      <section className="mb-5 rounded-2xl bg-card p-4">
        <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-muted-foreground">{t("Last time")}</h2>
        {last.length ? (
          <>
            <p className="mb-2 text-xs text-muted-foreground">{last[0] ? formatDateTime(last[0].completed_at) : ""}</p>
            <div className="flex flex-wrap gap-2">{last.map((s) => <span key={s.set_number} className="rounded-lg bg-muted px-3 py-1 font-display text-lg font-bold">{s.reps} × {Number(s.weight)} kg</span>)}</div>
          </>
        ) : <p className="text-muted-foreground">{t("First time doing this exercise.")}</p>}
      </section>
      <ul className="flex flex-col gap-3">
        {sets?.map((s, i) => (
          <li key={i} className={`rounded-2xl p-4 ${s.done ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}>
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-xl font-bold uppercase">{t("Set")} {i + 1}</span>
              <Button variant={s.done ? "default" : "secondary"} onClick={() => toggle(i)} className="h-11 gap-1 rounded-full px-4 font-bold">
                <Check className="h-5 w-5" />{s.done ? t("Done") : t("Set done")}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" disabled={s.done} aria-label={`${t("Edit")} ${t("Reps")} ${t("for set")} ${i + 1}`} aria-haspopup="dialog" onClick={() => setEditing({ index: i, focus: "reps" })} className="h-16 justify-between px-3">
                <span className="flex flex-col items-start"><span className="text-xs uppercase text-muted-foreground">{t("Reps")}</span><span className="font-display text-2xl font-bold">{s.reps}</span></span><ChevronDown />
              </Button>
              <Button variant="secondary" disabled={s.done} aria-label={`${t("Edit")} ${t("Weight kg")} ${t("for set")} ${i + 1}`} aria-haspopup="dialog" onClick={() => setEditing({ index: i, focus: "weight" })} className="h-16 justify-between px-3">
                <span className="flex flex-col items-start"><span className="text-xs uppercase text-muted-foreground">{t("Weight kg")}</span><span className="font-display text-2xl font-bold">{s.weight}</span></span><ChevronDown />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {sets ? (
        <button onClick={() => { const l = sets[sets.length - 1]; setSets([...sets, { reps: l?.reps ?? 10, weight: l?.weight ?? 0, done: false }]); }} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-border text-muted-foreground">
          <Plus className="h-5 w-5" /> {t("Add set")}
        </button>
      ) : <p className="text-muted-foreground">{t("Loading…")}</p>}
      <BottomBar>
        <button onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId } })} className="h-14 flex-1 rounded-2xl bg-primary text-lg font-bold uppercase text-primary-foreground">{t("Exercise done")}</button>
      </BottomBar>
      {editing && editingSet && !editingSet.done ? (
        <SetPicker setNumber={editing.index + 1} reps={editingSet.reps} weight={editingSet.weight} focus={editing.focus}
          onClose={() => setEditing(null)} onSave={(values) => { update(editing.index, values); setEditing(null); }} />
      ) : null}
    </Screen>
  );
}

function TimedExercise({ trainingId, exerciseId, name, plannedMinutes, history }: {
  trainingId: string; exerciseId: string; name: string; plannedMinutes: number;
  history: { id: string; training_id: string; duration_minutes: number | null; completed_at: string }[];
}) {
  const { t } = usePreferences();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const current = history.find((row) => row.training_id === trainingId && row.duration_minutes !== null);
  const previous = history.find((row) => row.training_id !== trainingId && row.duration_minutes !== null);
  const [minutes, setMinutes] = useState(String(current?.duration_minutes ?? plannedMinutes));
  const [busy, setBusy] = useState(false);
  const duration = parseMinutes(minutes);
  async function toggle() {
    if (busy || (!current && duration === null)) return;
    setBusy(true);
    try {
      const result = current ? await supabase.from("training_sets").delete().eq("id", current.id)
        : await supabase.from("training_sets").insert({ training_id: trainingId, exercise_id: exerciseId, set_number: 1, reps: 0, weight: 0, duration_minutes: duration });
      if (result.error) throw new Error(result.error.message);
      await Promise.all([qc.invalidateQueries({ queryKey: keys.exerciseHistory(exerciseId) }), qc.invalidateQueries({ queryKey: keys.trainingSets(trainingId) }), qc.invalidateQueries({ queryKey: keys.stats })]);
    } catch { toast.error(t("Could not save duration.")); }
    finally { setBusy(false); }
  }
  return <Screen>
    <AppHeader title={name} back={{ to: "/train/$trainingId", params: { trainingId } }} />
    <section className="mb-5 rounded-2xl bg-card p-4">
      <h2 className="mb-2 text-sm font-bold uppercase text-muted-foreground">{t("Last time")}</h2>
      {previous ? <p>{previous.duration_minutes} min · {formatDateTime(previous.completed_at)}</p> : <p className="text-muted-foreground">{t("First time doing this exercise.")}</p>}
    </section>
    <section className={`rounded-2xl p-4 ${current ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}>
      <label className="block font-semibold">{t("Duration (minutes)")}
        <input inputMode="decimal" value={minutes} disabled={!!current || busy} onChange={(e) => setMinutes(e.target.value)} className="mt-3 h-16 w-full rounded-xl bg-secondary px-4 font-display text-2xl font-bold" />
      </label>
      {duration === null ? <p role="alert" className="mt-2 text-sm text-destructive">{t("Enter a duration greater than 0 and up to 600 minutes.")}</p> : null}
      <Button disabled={busy || (!current && duration === null)} onClick={toggle} className="mt-4 h-12 w-full"><Check />{current ? t("Undo") : t("Cardio done")}</Button>
    </section>
    <BottomBar><Button className="h-14 flex-1" onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId } })}>{t("Exercise done")}</Button></BottomBar>
  </Screen>;
}
