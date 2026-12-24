import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { exerciseHistory, getPlan, getTraining, keys, type PlanExercise } from "@/lib/db";
import { appendSupersetRound, interleaveSets, lastEntry, planBlocks, type WorkoutDraftSet } from "@/lib/workout";
import { AppHeader, BottomBar, Screen } from "@/components/app/AppHeader";
import { Button } from "@/components/ui/button";
import { SetPicker } from "@/components/app/SetPicker";
import { useCycleWeek } from "@/components/app/CycleBanner";
import { deloadDraft } from "@/lib/cycles";

export const Route = createFileRoute("/_authenticated/train/$trainingId/superset/$groupId")({
  head: () => ({ meta: [
    { title: "Log superset — RepLog" },
    { name: "description", content: "Log alternating sets for both superset exercises and add rounds." },
    { property: "og:title", content: "Log superset — RepLog" },
    { property: "og:description", content: "Log alternating sets for both superset exercises and add rounds." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SupersetPage,
});

function SupersetPage() {
  const { t } = usePreferences();
  const { trainingId, groupId } = Route.useParams();
  const training = useQuery({ queryKey: keys.training(trainingId), queryFn: () => getTraining(trainingId) });
  const planId = training.data?.plan_id;
  const plan = useQuery({ queryKey: keys.plan(planId ?? ""), queryFn: () => getPlan(planId ?? ""), enabled: !!planId });
  const cycle = useCycleWeek();
  const block = planBlocks(plan.data?.items ?? []).find((item) => item.kind === "superset" && item.group === groupId);
  if (training.isLoading || cycle.loading || (planId && plan.isLoading)) return <Screen><AppHeader title={t("Superset")} back={{ to: "/train/$trainingId", params: { trainingId } }} /><p className="text-muted-foreground">{t("Loading…")}</p></Screen>;
  if (training.error || plan.error || block?.kind !== "superset") return <Screen><AppHeader title={t("Superset")} back={{ to: "/train/$trainingId", params: { trainingId } }} /><p>{t("Superset not found in this training plan.")}</p></Screen>;
  return <SupersetHistory key={`${trainingId}:${groupId}`} trainingId={trainingId} items={block.items} deloadFrom={cycle.deloadFrom} />;
}

type History = Awaited<ReturnType<typeof exerciseHistory>>;

function SupersetHistory({ trainingId, items, deloadFrom }: { trainingId: string; items: [PlanExercise, PlanExercise]; deloadFrom: Date | null }) {
  const { t } = usePreferences();
  const histories = useQueries({ queries: items.map((item) => ({ queryKey: keys.exerciseHistory(item.exercise_id), queryFn: () => exerciseHistory(item.exercise_id) })) });
  const a = histories[0];
  const b = histories[1];
  if (a?.error || b?.error) return <Screen><AppHeader title={t("Superset")} back={{ to: "/train/$trainingId", params: { trainingId } }} /><p>{t("Could not load exercise history. Please try again.")}</p></Screen>;
  if (!a?.data || !b?.data) return <Screen><AppHeader title={t("Superset")} back={{ to: "/train/$trainingId", params: { trainingId } }} /><p className="text-muted-foreground">{t("Loading sets…")}</p></Screen>;
  return <SupersetLogger trainingId={trainingId} items={items} histories={[a.data.filter((row) => !row.circuit_id), b.data.filter((row) => !row.circuit_id)]} deloadFrom={deloadFrom} />;
}

function SupersetLogger({ trainingId, items, histories, deloadFrom }: { trainingId: string; items: [PlanExercise, PlanExercise]; histories: [History, History]; deloadFrom: Date | null }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const previous = histories.map((history) => lastEntry(history, trainingId));
  const initial = (side: 0 | 1): WorkoutDraftSet[] => {
    const current = histories[side].filter((row) => row.training_id === trainingId);
    const last = previous[side] ?? [];
    const target = items[side];
    // Deload week: the app reduces sets and weight itself instead of using the planned or last values.
    const draft = deloadFrom ? deloadDraft({ sets: target.target_sets, reps: target.target_reps, weight: Number(target.target_weight) }, last, deloadFrom) : null;
    const count = Math.max(draft ? draft.length : Math.max(target.target_sets, last.length), ...current.map((row) => row.set_number));
    return Array.from({ length: count }, (_, index) => {
      const saved = current.find((row) => row.set_number === index + 1);
      if (saved) return { id: saved.id, reps: saved.reps, weight: Number(saved.weight), done: true };
      return { reps: draft?.[index]?.reps ?? last[index]?.reps ?? target.target_reps, weight: Number(draft?.[index]?.weight ?? last[index]?.weight ?? target.target_weight), done: false };
    });
  };
  const [sets, setSets] = useState<[WorkoutDraftSet[], WorkoutDraftSet[]]>(() => [initial(0), initial(1)]);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<{ side: 0 | 1; index: number; focus: "reps" | "weight" } | null>(null);
  const rows = interleaveSets(sets[0], sets[1]);
  const next = rows.find((row) => !row.value.done);
  const editingSet = editing ? sets[editing.side][editing.index] : undefined;
  const update = (side: 0 | 1, index: number, patch: Partial<WorkoutDraftSet>) => setSets((all) => {
    const copy: [WorkoutDraftSet[], WorkoutDraftSet[]] = [all[0], all[1]];
    copy[side] = copy[side].map((row, i) => i === index ? { ...row, ...patch } : row);
    return copy;
  });
  async function toggle(side: 0 | 1, index: number) {
    const set = sets[side][index];
    if (!set || busy) return;
    setBusy(true);
    try {
      if (set.done && set.id) {
        const { error } = await supabase.from("training_sets").delete().eq("id", set.id).eq("training_id", trainingId);
        if (error) throw new Error(error.message);
        const { id: _id, ...draft } = set;
        setSets((all) => {
          const copy: [WorkoutDraftSet[], WorkoutDraftSet[]] = [all[0], all[1]];
          copy[side] = copy[side].map((row, i) => i === index ? { ...draft, done: false } : row);
          return copy;
        });
      } else {
        const { data, error } = await supabase.from("training_sets").insert({ training_id: trainingId, exercise_id: items[side].exercise_id, set_number: index + 1, reps: set.reps, weight: set.weight }).select("id").single();
        if (error) throw new Error(error.message);
        update(side, index, { id: data.id, done: true });
      }
      await Promise.all([
        qc.invalidateQueries({ queryKey: keys.trainingSets(trainingId) }),
        qc.invalidateQueries({ queryKey: keys.exerciseHistory(items[side].exercise_id) }),
        qc.invalidateQueries({ queryKey: keys.stats }),
      ]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not save set."));
    } finally { setBusy(false); }
  }
  return <Screen>
    <AppHeader title={t("Superset")} back={{ to: "/train/$trainingId", params: { trainingId } }} />
    <div className="mb-5 space-y-3 border-b border-border pb-4">
      {items.map((item, side) => <div key={item.id}>
        <h2 className="break-words text-lg font-bold">{side === 0 ? "A" : "B"} · {item.exercises?.name}</h2>
        <p className="text-sm text-muted-foreground">{t("Last time")}: {(previous[side] ?? []).map((set) => `${set.reps} × ${Number(set.weight)} kg`).join(" · ") || t("No previous sets")}</p>
      </div>)}
    </div>
    <ul className="space-y-3" aria-label={t("Superset sets")}>
      {rows.map(({ side, index, value }) => <li key={`${side}:${index}`} className={`rounded-lg p-4 ${value.done ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"} ${next?.side === side && next.index === index ? "ring-2 ring-primary" : ""}`}>
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="min-w-0"><p className="text-xl font-bold">{side === 0 ? "A" : "B"}{index + 1}</p><p className="break-words text-sm text-muted-foreground">{items[side].exercises?.name}</p></div>
          <Button variant={value.done ? "default" : "secondary"} disabled={busy} aria-label={`${value.done ? t("Undo") : t("Complete")} ${side === 0 ? "A" : "B"}${index + 1}`} onClick={() => toggle(side, index)} className="h-11 shrink-0"><Check />{value.done ? t("Done") : t("Set done")}</Button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {(["reps", "weight"] as const).map((focus) => <Button key={focus} variant="secondary" disabled={value.done || busy} aria-label={`${t("Edit")} ${t(focus === "reps" ? "Reps" : "Weight kg")} ${t("for")} ${side === 0 ? "A" : "B"}${index + 1}`} aria-haspopup="dialog" onClick={() => setEditing({ side, index, focus })} className="h-16 justify-between px-3">
            <span className="flex min-w-0 flex-col items-start"><span className="text-xs uppercase text-muted-foreground">{focus === "reps" ? t("Reps") : t("Weight kg")}</span><span className="text-2xl font-bold">{value[focus]}</span></span><ChevronDown className="shrink-0" />
          </Button>)}
        </div>
      </li>)}
    </ul>
    <Button variant="outline" disabled={busy} className="mt-4 h-12 w-full border-dashed" onClick={() => setSets((all) => appendSupersetRound(all))}><Plus />{t("Add set to both exercises")}</Button>
    <BottomBar><Button disabled={busy} className="h-14 flex-1 text-lg font-bold uppercase" onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId } })}>{t("Superset done")}</Button></BottomBar>
    {editing && editingSet && !editingSet.done ? <SetPicker setNumber={editing.index + 1} reps={editingSet.reps} weight={editingSet.weight} focus={editing.focus} onClose={() => setEditing(null)} onSave={(values) => { update(editing.side, editing.index, values); setEditing(null); }} /> : null}
  </Screen>;
}