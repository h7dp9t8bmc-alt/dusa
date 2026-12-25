import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Timer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { keys, type PlanCircuit, type PlanExercise } from "@/lib/db";
import { circuitSchema, stationSchema } from "@/lib/circuits";
import { exerciseLabel } from "@/lib/exercise-catalog";
import { usePreferences } from "./PreferencesProvider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

export function CircuitEditor({ planId, items, circuits }: { planId: string; items: PlanExercise[]; circuits: PlanCircuit[] }) {
  const { t, preferences } = usePreferences();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false), [busy, setBusy] = useState(false);
  const [membership, setMembership] = useState<Record<string, string | null>>({});
  const refresh = () => qc.invalidateQueries({ queryKey: keys.plan(planId) });
  async function run(action: () => PromiseLike<{ error: { message: string } | null }>) {
    if (busy) return;
    setBusy(true);
    try { const { error } = await action(); if (error) throw new Error(error.message); await refresh(); }
    catch { toast.error(t("Could not save circuit. Please try again.")); }
    finally { setBusy(false); setMembership({}); }
  }
  async function add() {
    await run(() => supabase.from("plan_circuits").insert({ plan_id: planId }));
    setOpen(true);
  }
  return <section className="mb-5 space-y-3" aria-label={t("Circuit training")}>
    <div className="grid grid-cols-2 gap-2">
      <Button variant="secondary" disabled={busy || circuits.length >= 20} className="h-auto min-h-12 whitespace-normal" onClick={add}><Timer className="shrink-0" />{t("Add circuit block")}</Button>
      <Button variant="outline" disabled={!circuits.length} className="h-auto min-h-12 whitespace-normal" onClick={() => setOpen(true)}>{t("Manage circuits")}</Button>
    </div>
    <p className="text-sm text-muted-foreground">{t("A plan with only circuit stations is a circuit plan. You can also combine circuits with normal exercises.")}</p>
    <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-2xl">
        <DialogTitle>{t("Manage circuits")}</DialogTitle>
        <DialogDescription>{t("Choose stations from your plan. Each station has its own work time and a pause afterwards.")}</DialogDescription>
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          {circuits.map((circuit, index) => <section key={circuit.id} className="min-w-0 space-y-3 rounded-2xl border border-border p-3" aria-label={`${t("Circuit")} ${index + 1}`}>
            <div className="flex items-center justify-between gap-2"><h3 className="font-bold">{t("Circuit")} {index + 1}</h3><Button size="icon" variant="ghost" aria-label={`${t("Remove circuit")} ${index + 1}`} onClick={() => run(() => supabase.from("plan_circuits").delete().eq("id", circuit.id).eq("plan_id", planId))}><Trash2 /></Button></div>
            <div className="grid grid-cols-2 gap-2">
              {(["rounds", "round_rest_seconds"] as const).map((field) => <label key={field} className="text-sm">{t(field === "rounds" ? "Rounds" : "Round rest (seconds)")}
                <input type="number" inputMode="numeric" key={circuit[field]} min={field === "rounds" ? 1 : 0} max={field === "rounds" ? 50 : 3600} defaultValue={circuit[field]} className="mt-1 h-11 w-full rounded-lg bg-secondary px-3" onBlur={(event) => {
                  const value = Number(event.target.value);
                  if (!event.target.value.trim() || !circuitSchema.safeParse({ ...circuit, [field]: value }).success) { event.target.value = String(circuit[field]); toast.error(t("Use whole numbers within the allowed range.")); return; }
                  if (value !== circuit[field]) void run(() => supabase.from("plan_circuits").update(field === "rounds" ? { rounds: value } : { round_rest_seconds: value }).eq("id", circuit.id).eq("plan_id", planId));
                }} />
              </label>)}
            </div>
            <p className="text-xs text-muted-foreground">{t("Rounds: 1–50. Times: work 5–3600 s, pauses 0–3600 s. Round rest replaces the pause after the last station; no pause after the final round.")}</p>
            {items.filter((item) => !item.superset_group && (!item.circuit_id || item.circuit_id === circuit.id)).map((item) => <label key={item.id} className="flex min-h-12 items-center gap-3 rounded-xl bg-secondary p-3">
              <input type="checkbox" className="h-5 w-5 shrink-0 accent-primary" checked={(Object.hasOwn(membership, item.id) ? membership[item.id] : item.circuit_id) === circuit.id} onChange={(event) => { const circuitId = event.target.checked ? circuit.id : null; setMembership((current) => ({ ...current, [item.id]: circuitId })); void run(() => supabase.from("plan_exercises").update({ circuit_id: circuitId, work_seconds: item.work_seconds ?? 45, rest_seconds: item.rest_seconds ?? 15 }).eq("id", item.id).eq("plan_id", planId)); }} />
              <span className="min-w-0 break-words">{exerciseLabel(item.exercises?.name ?? "", preferences.language)}</span>
            </label>)}
            {!items.some((item) => !item.superset_group && (!item.circuit_id || item.circuit_id === circuit.id)) ? <p className="text-sm text-muted-foreground">{t("Add exercises to the plan first, then select them here.")}</p> : null}
          </section>)}
          <p className="text-sm text-muted-foreground">{t("Removing a circuit keeps its exercises in the plan. Superset exercises cannot be circuit stations at the same time.")}</p>
        </fieldset>
        <Button disabled={busy} onClick={() => setOpen(false)}>{t("Done")}</Button>
      </DialogContent>
    </Dialog>
  </section>;
}

export function CircuitStationFields({ item, planId }: { item: PlanExercise; planId: string }) {
  const { t } = usePreferences();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  return <div className="mt-3 grid grid-cols-2 gap-2">
    {(["work_seconds", "rest_seconds"] as const).map((field) => <label key={field} className="text-xs uppercase text-muted-foreground">{t(field === "work_seconds" ? "Work time (seconds)" : "Station rest (seconds)")}
      <input type="number" inputMode="numeric" disabled={busy} min={field === "work_seconds" ? 5 : 0} max={3600} key={item[field]} defaultValue={item[field] ?? (field === "work_seconds" ? 45 : 15)} className="mt-1 h-11 w-full rounded-lg bg-muted px-3 text-center text-lg font-bold" onBlur={async (event) => {
        const value = Number(event.target.value), original = item[field] ?? (field === "work_seconds" ? 45 : 15);
        if (!event.target.value.trim() || !stationSchema.safeParse({ work_seconds: item.work_seconds, rest_seconds: item.rest_seconds, [field]: value }).success) { event.target.value = String(original); toast.error(t("Use whole numbers within the allowed range.")); return; }
        if (original === value) return;
        setBusy(true);
        try { const { error } = await supabase.from("plan_exercises").update(field === "work_seconds" ? { work_seconds: value } : { rest_seconds: value }).eq("id", item.id).eq("plan_id", planId); if (error) throw new Error(error.message); await qc.invalidateQueries({ queryKey: keys.plan(planId) }); }
        catch { toast.error(t("Could not save circuit. Please try again.")); }
        finally { setBusy(false); }
      }} />
    </label>)}
  </div>;
}
