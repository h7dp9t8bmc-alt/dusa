import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Check, ChevronDown, Pause, Play, Plus, RotateCcw } from "lucide-react";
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
import { formatStopwatch, stopwatchMinutes, cardioAverage, cardioFields, cardioZone, cardioZones, parseDistance, parseHeartRate, parseWatts } from "@/lib/cardio";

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
  const rows = (history.data ?? []).filter((row) => !row.circuit_id);
  const last = lastEntry(rows, trainingId);

  useEffect(() => {
    if (timed || sets || !history.data || training.isLoading || cycle.loading || (planId && plan.isLoading)) return;
    const current = history.data.filter((s) => !s.circuit_id && s.training_id === trainingId).sort((a, b) => a.set_number - b.set_number);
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
    return <TimedExercise key={`${trainingId}-${exerciseId}`} trainingId={trainingId} exerciseId={exerciseId} name={exerciseLabel(name, preferences.language)} catalogName={name} plannedMinutes={Number(planned?.duration_minutes ?? 5)} history={history.data.filter((row) => !row.circuit_id)} />;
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

type TimedRow = {
  id: string; training_id: string; duration_minutes: number | null; completed_at: string;
  distance_km: number | null; avg_heart_rate: number | null; avg_watts: number | null; cardio_zone: string | null;
};

// Running stopwatches survive moving between screens of the open app; a reload starts fresh.
const stopwatches = new Map<string, { elapsed: number; startedAt: number | null }>();

function TimedExercise({ trainingId, exerciseId, name, catalogName, plannedMinutes, history }: {
  trainingId: string; exerciseId: string; name: string; catalogName: string; plannedMinutes: number; history: TimedRow[];
}) {
  const { t, preferences } = usePreferences();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const fields = cardioFields(catalogName);
  const current = history.find((row) => row.training_id === trainingId && row.duration_minutes !== null);
  const previous = history.find((row) => row.training_id !== trainingId && row.duration_minutes !== null);
  const text = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(Number(value)));
  const [minutes, setMinutes] = useState(String(current?.duration_minutes ?? plannedMinutes));
  const [distance, setDistance] = useState(text(current?.distance_km));
  const [heartRate, setHeartRate] = useState(text(current?.avg_heart_rate));
  const [power, setPower] = useState(text(current?.avg_watts));
  const [zone, setZone] = useState<string | null>(current?.cardio_zone ?? null);
  const [more, setMore] = useState(!!(current?.avg_heart_rate || current?.avg_watts || current?.cardio_zone));
  const [busy, setBusy] = useState(false);
  const watchKey = `${trainingId}:${exerciseId}`;
  const [watch, setWatch] = useState<{ elapsed: number; startedAt: number | null }>({ elapsed: 0, startedAt: null });
  const [now, setNow] = useState(0);
  useEffect(() => { const saved = stopwatches.get(watchKey); if (saved) { setNow(Date.now()); setWatch(saved); } }, [watchKey]);
  useEffect(() => {
    if (watch.startedAt === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [watch.startedAt]);
  const elapsed = watch.elapsed + (watch.startedAt === null ? 0 : Math.max(0, now - watch.startedAt));
  const running = watch.startedAt !== null;
  function updateWatch(next: { elapsed: number; startedAt: number | null }) {
    if (next.elapsed === 0 && next.startedAt === null) stopwatches.delete(watchKey); else stopwatches.set(watchKey, next);
    setNow(Date.now()); setWatch(next);
  }
  function startWatch() { updateWatch({ elapsed: watch.elapsed, startedAt: Date.now() }); }
  function stopWatch() {
    const total = watch.elapsed + (watch.startedAt === null ? 0 : Date.now() - watch.startedAt);
    updateWatch({ elapsed: total, startedAt: null });
    setMinutes(String(stopwatchMinutes(total)));
  }
  const duration = parseMinutes(minutes);
  const km = fields.metric ? parseDistance(distance) : undefined;
  const bpm = parseHeartRate(heartRate);
  const watts = fields.watts ? parseWatts(power) : undefined;
  const invalid = duration === null || km === null || bpm === null || watts === null;
  const num = (value: number) => value.toLocaleString(preferences.language === "de" ? "de-DE" : "en-US", { maximumFractionDigits: 2 });
  const averageText = (min: number, dist: number) => {
    const average = cardioAverage(min, dist);
    if (!average) return null;
    return fields.metric === "pace" ? `Ø ${average.pace} min/km · ${num(average.kmh)} km/h` : `Ø ${num(average.kmh)} km/h`;
  };
  const average = duration && km ? averageText(duration, km) : null;
  const summary = (row: TimedRow) => [
    `${num(Number(row.duration_minutes))} min`,
    row.distance_km ? `${num(Number(row.distance_km))} km` : null,
    row.distance_km ? averageText(Number(row.duration_minutes), Number(row.distance_km)) : null,
    cardioZone(row.cardio_zone) ? t(cardioZone(row.cardio_zone)?.label ?? "") : null,
    row.avg_heart_rate ? `${row.avg_heart_rate} bpm` : null,
    row.avg_watts ? `${row.avg_watts} W` : null,
  ].filter(Boolean).join(" · ");
  const locked = !!current || busy;
  const inputClass = "mt-2 h-14 w-full rounded-xl bg-secondary px-4 font-display text-2xl font-bold disabled:opacity-70";
  async function toggle() {
    if (busy || (!current && invalid)) return;
    setBusy(true);
    try {
      const result = current ? await supabase.from("training_sets").delete().eq("id", current.id)
        : await supabase.from("training_sets").insert({
          training_id: trainingId, exercise_id: exerciseId, set_number: 1, reps: 0, weight: 0, duration_minutes: duration,
          distance_km: km ?? null, avg_heart_rate: bpm ?? null, avg_watts: watts ?? null, cardio_zone: zone,
        });
      if (result.error) throw new Error(result.error.message);
      if (!current) updateWatch({ elapsed: 0, startedAt: null });
      await Promise.all([qc.invalidateQueries({ queryKey: keys.exerciseHistory(exerciseId) }), qc.invalidateQueries({ queryKey: keys.trainingSets(trainingId) }), qc.invalidateQueries({ queryKey: keys.stats })]);
    } catch { toast.error(t("Could not save duration.")); }
    finally { setBusy(false); }
  }
  return <Screen>
    <AppHeader title={name} back={{ to: "/train/$trainingId", params: { trainingId } }} />
    <section aria-label={t("Last time")} className="mb-5 rounded-2xl bg-card p-4">
      <h2 className="mb-2 text-sm font-bold uppercase text-muted-foreground">{t("Last time")}</h2>
      {previous ? <><p className="font-semibold">{summary(previous)}</p><p className="text-xs text-muted-foreground">{formatDateTime(previous.completed_at)}</p></> : <p className="text-muted-foreground">{t("First time doing this exercise.")}</p>}
    </section>
    <section className={`rounded-2xl p-4 ${current ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"}`}>
      {current ? null : <div role="group" aria-label={t("Stopwatch")} className="mb-5 rounded-xl bg-muted p-4 text-center">
        <p className="text-xs font-bold uppercase text-muted-foreground">{t("Stopwatch")}</p>
        <p role="timer" aria-label={t("Elapsed time")} className="my-2 font-display text-5xl font-bold tabular-nums">{formatStopwatch(elapsed)}</p>
        <div className="flex gap-2">
          {running ? <Button type="button" onClick={stopWatch} className="h-12 flex-1"><Pause />{t("Stop")}</Button>
            : <Button type="button" onClick={startWatch} disabled={busy} className="h-12 flex-1"><Play />{elapsed ? t("Continue") : t("Start")}</Button>}
          {!running && elapsed ? <Button type="button" variant="secondary" onClick={() => updateWatch({ elapsed: 0, startedAt: null })} className="h-12"><RotateCcw />{t("Reset")}</Button> : null}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{running ? t("Stop the stopwatch when you finish. The time is entered for you.") : elapsed ? t("The time was entered below. Add your values, then tap Cardio done.") : t("Start the stopwatch, or simply type in your time below.")}</p>
      </div>}
      <p className="mb-4 text-sm text-muted-foreground">{t("Only the time is required. Everything else is optional.")}</p>
      <label className="block font-semibold">{t("Duration (minutes)")}
        <input inputMode="decimal" value={minutes} disabled={locked || running} onChange={(e) => setMinutes(e.target.value)} className={inputClass} />
      </label>
      {duration === null ? <p role="alert" className="mt-2 text-sm text-destructive">{t("Enter a duration greater than 0 and up to 600 minutes.")}</p> : null}
      {fields.metric ? <>
        <label className="mt-4 block font-semibold">{t("Distance (km), optional")}
          <input inputMode="decimal" value={distance} disabled={locked} onChange={(e) => setDistance(e.target.value)} className={inputClass} />
        </label>
        {km === null ? <p role="alert" className="mt-2 text-sm text-destructive">{t("Enter a distance greater than 0 and up to 1000 km.")}</p> : null}
        <p role="status" aria-label={t("Average")} className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm">
          {average ? <><span className="text-muted-foreground">{t("Average")}: </span><span className="font-display text-lg font-bold">{average}</span></>
            : <span className="text-muted-foreground">{t("Enter the distance and the app works out your average.")}</span>}
        </p>
      </> : null}
      <details open={more} onToggle={(e) => setMore(e.currentTarget.open)} className="mt-4 rounded-xl border border-border px-4 py-3">
        <summary className="cursor-pointer font-semibold">{t("More values (optional)")}</summary>
        <fieldset disabled={locked} className="mt-4">
          <legend className="font-semibold">{t("Training zone")}</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {cardioZones.map((item) => <Button key={item.id} type="button" variant={zone === item.id ? "default" : "secondary"} aria-pressed={zone === item.id}
              aria-label={`${t(item.label)} – ${t(item.name)}`} onClick={() => setZone(zone === item.id ? null : item.id)} className="h-12 font-bold">{t(item.label)}</Button>)}
          </div>
          <p className="mt-2 text-sm text-muted-foreground">{cardioZone(zone) ? `${t(cardioZone(zone)?.name ?? "")}: ${t(cardioZone(zone)?.hint ?? "")}` : t("Tap a zone if you train by zones. Tap again to clear it.")}</p>
        </fieldset>
        <label className="mt-4 block font-semibold">{t("Average heart rate (bpm)")}
          <input inputMode="numeric" value={heartRate} disabled={locked} onChange={(e) => setHeartRate(e.target.value)} className={inputClass} />
        </label>
        {bpm === null ? <p role="alert" className="mt-2 text-sm text-destructive">{t("Enter a heart rate between 30 and 250.")}</p> : null}
        {fields.watts ? <>
          <label className="mt-4 block font-semibold">{t("Average power (watts)")}
            <input inputMode="numeric" value={power} disabled={locked} onChange={(e) => setPower(e.target.value)} className={inputClass} />
          </label>
          {watts === null ? <p role="alert" className="mt-2 text-sm text-destructive">{t("Enter a power between 1 and 2500 watts.")}</p> : null}
        </> : null}
      </details>
      <Button disabled={busy || (!current && (invalid || running))} onClick={toggle} className="mt-4 h-12 w-full"><Check />{current ? t("Undo") : t("Cardio done")}</Button>
    </section>
    <BottomBar><Button className="h-14 flex-1" onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId } })}>{t("Exercise done")}</Button></BottomBar>
  </Screen>;
}
