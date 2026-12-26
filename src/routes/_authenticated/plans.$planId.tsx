import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowDown, ArrowUp, Link2, Trash2, Unlink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createExercise, getPlan, keys, listExercises, type PlanExercise } from "@/lib/db";
import { movePlanBlock, planBlocks } from "@/lib/workout";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { ExerciseCatalog } from "@/components/app/ExerciseCatalog";
import { planColorNames, planColors, planColorValue, toPlanColor } from "@/lib/calendar";
import { cardioEntry, exerciseLabel, matchingExercise, parseMinutes, type CardioExercise, type CatalogExercise } from "@/lib/exercise-catalog";
import { CircuitEditor, CircuitStationFields } from "@/components/app/CircuitEditor";
import { NumberInput } from "@/components/app/NumberInput";
import { PlanExport } from "@/components/app/PlanTransfer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";

export const Route = createFileRoute("/_authenticated/plans/$planId")({
  head: () => ({ meta: [{ title: "Edit plan — RepLog" }, { name: "description", content: "Edit a training plan." }, { property: "og:title", content: "Edit plan — RepLog" }, { property: "og:description", content: "Edit a training plan." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: PlanEdit,
});

function PlanEdit() {
  const { t, preferences } = usePreferences();
  const { planId } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const plan = useQuery({ queryKey: keys.plan(planId), queryFn: () => getPlan(planId) });
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const [newEx, setNewEx] = useState("");
  const [adding, setAdding] = useState(false);
  const [supersetsOpen, setSupersetsOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [savingSuperset, setSavingSuperset] = useState(false);
  const [savingOrder, setSavingOrder] = useState(false);
  const refresh = () => qc.invalidateQueries({ queryKey: keys.plan(planId) });
  const run = async (p: PromiseLike<{ error: { message: string } | null }>) => { const { error } = await p; if (error) toast.error(error.message); refresh(); };

  async function addExercise(id: string, duration?: number) {
    const position = Math.max(-1, ...(plan.data?.items ?? []).map((item) => item.position)) + 1;
    const { error } = await supabase.from("plan_exercises").insert({ plan_id: planId, exercise_id: id, position, ...(duration === undefined ? {} : { duration_minutes: duration, target_sets: 1, target_reps: 1, target_weight: 0 }) });
    if (error) throw new Error(error.message);
    await refresh();
  }
  async function selectExercise(entry: CatalogExercise | CardioExercise | string, duration?: number) {
    if (adding || !plan.data || !exercises.data) return;
    setAdding(true);
    try {
      const name = typeof entry === "string" ? entry.trim() : entry.name;
      if (!name) return;
      const existing = typeof entry === "string"
        ? exercises.data.find((exercise) => exercise.name.trim().toLowerCase() === name.toLowerCase())
        : matchingExercise(entry, exercises.data);
      if (existing && used.has(existing.id)) return;
      const exercise = existing ?? await createExercise(name);
      await qc.invalidateQueries({ queryKey: keys.exercises });
      const timed = cardioEntry(name);
      await addExercise(exercise.id, duration ?? (timed ? 5 : undefined));
      if (typeof entry === "string") setNewEx("");
    } catch {
      toast.error(t("Could not add exercise. Please try again."));
    } finally { setAdding(false); }
  }
  async function del() {
    const { error } = await supabase.from("plans").delete().eq("id", planId);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: keys.plans }); qc.invalidateQueries({ queryKey: keys.planDaysAll }); navigate({ to: "/plans" });
  }
  const used = new Set(plan.data?.items.map((i) => i.exercise_id));
  const blocks = planBlocks(plan.data?.items ?? []);
  const available = (plan.data?.items ?? []).filter((item) => !item.superset_group && !item.duration_minutes && !item.circuit_id);
  async function move(index: number, direction: -1 | 1) {
    if (!plan.data || savingOrder || savingSuperset) return;
    const items = movePlanBlock(plan.data.items, index, direction);
    if (items === plan.data.items) return;
    setSavingOrder(true);
    try {
      const results = await Promise.all(items.map((item) => supabase.from("plan_exercises")
        .update({ position: item.position }).eq("plan_id", planId).eq("id", item.id)));
      const failed = results.find((result) => result.error);
      if (failed?.error) throw new Error(failed.error.message);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not save exercise order."));
    } finally {
      await refresh();
      setSavingOrder(false);
    }
  }
  async function saveSuperset(group: string | null) {
    if (savingSuperset) return;
    const ids = group
      ? (plan.data?.items ?? []).filter((item) => item.superset_group === group).map((item) => item.id)
      : selected.filter((id) => available.some((item) => item.id === id));
    if (ids.length !== 2) return;
    setSavingSuperset(true);
    try {
      const { error } = await supabase.from("plan_exercises")
        .update({ superset_group: group ? null : crypto.randomUUID() })
        .eq("plan_id", planId).in("id", ids);
      if (error) throw new Error(error.message);
      await refresh();
      setSelected([]);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Could not update superset."));
    } finally {
      setSavingSuperset(false);
    }
  }
  async function remove(i: PlanExercise) {
    if (i.superset_group) {
      const { error } = await supabase.from("plan_exercises").update({ superset_group: null }).eq("superset_group", i.superset_group);
      if (error) { toast.error(error.message); return; }
    }
    await run(supabase.from("plan_exercises").delete().eq("id", i.id));
  }
  async function removeExercise(exerciseId: string) {
    const item = plan.data?.items.find((i) => i.exercise_id === exerciseId);
    if (adding || !item) return;
    setAdding(true);
    try { await remove(item); } finally { setAdding(false); }
  }
  const card = (i: PlanExercise, tag?: string) => (
    <div key={i.id} className="rounded-2xl bg-card p-4">
      <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <span className="flex min-w-0 items-center gap-2">
          {tag ? <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{tag}</span> : null}
          <span className="truncate text-lg font-semibold">{exerciseLabel(i.exercises?.name ?? "", preferences.language)}</span>
        </span>
        <button aria-label={t("Remove")} onClick={() => remove(i)} className="text-muted-foreground"><Trash2 className="h-5 w-5" /></button>
      </div>
      {i.duration_minutes && !i.circuit_id ? <div className="block text-xs uppercase text-muted-foreground">{t("Duration (minutes)")}
        <NumberInput label={t("Duration (minutes)")} key={i.duration_minutes} value={i.duration_minutes} min={0.5} max={600} step={0.5} onCommit={(text) => {
          const minutes = parseMinutes(text);
          if (minutes === null) { toast.error(t("Enter a duration greater than 0 and up to 600 minutes.")); return; }
          if (minutes !== i.duration_minutes) void run(supabase.from("plan_exercises").update({ duration_minutes: minutes }).eq("id", i.id));
        }} />
      </div> : i.duration_minutes ? null : <div className={`grid ${i.circuit_id ? "grid-cols-2" : "grid-cols-3"} gap-2 text-center text-xs uppercase text-muted-foreground`}>
        {(["target_sets", "target_reps", "target_weight"] as const).filter((field) => !i.circuit_id || field !== "target_sets").map((f) => (
          <div key={f}>{f === "target_sets" ? t("Sets") : f === "target_reps" ? t("Reps") : t("Kg")}
            <NumberInput label={f === "target_sets" ? t("Sets") : f === "target_reps" ? t("Reps") : t("Weight kg")} value={i[f]} step={f === "target_weight" ? 2.5 : 1} max={f === "target_weight" ? Math.max(500, i[f]) : Math.max(100, i[f])} onCommit={(text) => { const n = Number(text.replace(",", ".")); if (text.trim() && Number.isFinite(n) && n !== i[f]) void run(supabase.from("plan_exercises").update(f === "target_sets" ? { target_sets: n } : f === "target_reps" ? { target_reps: n } : { target_weight: n }).eq("id", i.id)); }} />
          </div>
        ))}
      </div>}
      {i.circuit_id ? <CircuitStationFields item={i} planId={planId} /> : null}
    </div>
  );

  return (
    <Screen>
      <AppHeader title={plan.data?.plan.name ?? t("Plan")} back={{ to: "/plans" }} right={<button aria-label={t("Delete plan")} onClick={del} className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-destructive"><Trash2 className="h-5 w-5" /></button>} />
      {plan.data ? <div className="mb-4 flex"><PlanExport plan={plan.data.plan} items={plan.data.items} circuits={plan.data.circuits} /></div> : null}
      {plan.data ? <div className="mb-5 rounded-2xl bg-card p-4">
        <p id="plan-color-label" className="mb-1 text-sm font-semibold">{t("Plan color")}</p>
        <p className="mb-3 text-sm text-muted-foreground">{t("This color marks the plan in the calendar.")}</p>
        <div role="radiogroup" aria-labelledby="plan-color-label" className="flex flex-wrap gap-3">
          {planColors.map((c) => {
            const active = toPlanColor(plan.data.plan.color) === c;
            return <button key={c} type="button" role="radio" aria-checked={active} aria-label={t(planColorNames[c])}
              onClick={async () => { await run(supabase.from("plans").update({ color: c }).eq("id", planId)); qc.invalidateQueries({ queryKey: keys.plans }); }}
              className={`h-11 w-11 rounded-full ${active ? "ring-4 ring-foreground ring-offset-2 ring-offset-card" : ""}`} style={{ backgroundColor: planColorValue[c] }} />;
          })}
        </div>
      </div> : null}
      {plan.data ? <CircuitEditor planId={planId} items={plan.data.items} circuits={plan.data.circuits} /> : null}
      <fieldset disabled={savingOrder} className="min-w-0">
      <ul aria-label={t("Plan exercises")} aria-busy={savingOrder} className="mb-6 flex flex-col gap-3">
        {blocks.map((b, index) => {
          const name = b.kind === "single" ? b.item.exercises?.name ?? t("Exercise") : `${t(b.kind === "circuit" ? "Circuit" : "Superset")} ${b.items.map((item) => item.exercises?.name).join(` ${t("and")} `)}`;
          return (
            <li key={b.kind === "single" ? b.item.id : b.group} className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-muted-foreground">{index + 1} / {blocks.length}</span>
                <div className="flex gap-1">
                  <Button variant="secondary" size="icon" className="h-11 w-11" aria-label={`${t("Move up")}: ${name}`} title={t("Move up")} disabled={index === 0 || savingOrder || savingSuperset} onClick={() => move(index, -1)}><ArrowUp /></Button>
                  <Button variant="secondary" size="icon" className="h-11 w-11" aria-label={`${t("Move down")}: ${name}`} title={t("Move down")} disabled={index === blocks.length - 1 || savingOrder || savingSuperset} onClick={() => move(index, 1)}><ArrowDown /></Button>
                </div>
              </div>
              {b.kind === "single" ? card(b.item) : b.kind === "circuit" ? <div className="rounded-3xl p-2 ring-2 ring-primary/60">
                <p className="mb-3 px-2 font-bold text-primary">{t("Circuit")} {Math.max(1, (plan.data?.circuits.findIndex((c) => c.id === b.group) ?? 0) + 1)} · {plan.data?.circuits.find((c) => c.id === b.group)?.rounds} {t("Rounds")}</p>
                <div className="space-y-2">{b.items.map((item, i) => card(item, String(i + 1)))}</div>
              </div> : (
                <div className="rounded-3xl p-2 ring-2 ring-primary/60">
                  <div className="mb-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 px-2">
                    <span className="font-display text-sm font-bold uppercase tracking-wider text-primary">{t("Superset")}</span>
                  </div>
                  <div className="flex flex-col gap-2">{card(b.items[0], "A")}{card(b.items[1], "B")}</div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{t("Add exercise")}</h2>
      <ExerciseCatalog exercises={exercises.data ?? []} used={used} busy={adding} ready={!!plan.data && !!exercises.data} onSelect={selectExercise} onSelectCardio={selectExercise} onRemove={removeExercise} />
      <h3 className="mb-2 font-semibold">{t("Your own exercises")}</h3>
      <div className="mb-3 flex gap-2">
        <input value={newEx} onChange={(e) => setNewEx(e.target.value)} placeholder={t("New exercise name")} aria-label={t("New exercise name")} className="h-12 min-w-0 flex-1 rounded-2xl border border-input bg-card px-4 outline-hidden" />
        <button disabled={adding || !newEx.trim() || !plan.data || !exercises.data} onClick={() => selectExercise(newEx)} className="h-12 rounded-2xl bg-primary px-4 font-bold text-primary-foreground">{t("Add")}</button>
      </div>
      <div className="flex flex-wrap gap-2">
        {exercises.data?.filter((e) => !used.has(e.id)).map((e) => (
          <button key={e.id} disabled={adding || !plan.data} onClick={() => selectExercise(e.name)} className="rounded-full bg-secondary px-4 py-2">+ {exerciseLabel(e.name, preferences.language)}</button>
        ))}
      </div>
      <Dialog open={supersetsOpen} onOpenChange={(open) => { setSupersetsOpen(open); if (!open) setSelected([]); }}>
        <DialogTrigger asChild>
          <Button variant="secondary" className="mt-6 h-14 w-full text-lg font-bold"><Link2 />{t("Manage supersets")}</Button>
        </DialogTrigger>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg">
          <DialogTitle>{t("Manage supersets")}</DialogTitle>
          <DialogDescription className="sr-only">{t("Link two exercises or unlink an existing superset.")}</DialogDescription>
          <fieldset disabled={savingSuperset} className="space-y-2">
            <legend className="mb-2 font-semibold">{t("Link exercises")} ({selected.length}/2)</legend>
            {available.map((item) => (
              <label key={item.id} className="flex min-h-12 items-center gap-3 rounded-lg bg-secondary px-3 py-2">
                <input type="checkbox" checked={selected.includes(item.id)} disabled={selected.length === 2 && !selected.includes(item.id)}
                  onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, item.id] : ids.filter((id) => id !== item.id))}
                  className="h-5 w-5 shrink-0 accent-primary" />
                <span className="min-w-0 break-words">{item.exercises?.name}</span>
              </label>
            ))}
            {!available.length ? <p className="text-sm text-muted-foreground">{t("No unlinked exercises.")}</p> : null}
            <Button className="h-12 w-full" disabled={selected.length !== 2 || savingSuperset} onClick={() => saveSuperset(null)}><Link2 />{t("Link selected exercises")}</Button>
          </fieldset>
          <section className="space-y-2 border-t border-border pt-4">
            <h2 className="font-semibold">{t("Linked pairs")}</h2>
            {blocks.filter((block) => block.kind === "superset").map((block) => block.kind === "superset" ? (
              <div key={block.group} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <span className="min-w-0 break-words text-sm">{block.items[0].exercises?.name} + {block.items[1].exercises?.name}</span>
                <Button variant="outline" disabled={savingSuperset} onClick={() => saveSuperset(block.group)}><Unlink />{t("Unlink")}</Button>
              </div>
            ) : null)}
            {!blocks.some((block) => block.kind === "superset") ? <p className="text-sm text-muted-foreground">{t("No linked pairs.")}</p> : null}
          </section>
        </DialogContent>
      </Dialog>
      </fieldset>
    </Screen>
  );
}
