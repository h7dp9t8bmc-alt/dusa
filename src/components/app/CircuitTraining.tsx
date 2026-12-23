import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Check, ChevronDown } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { keys, type PlanCircuit, type PlanExercise, type listTrainingSets } from "@/lib/db";
import { circuitTimeline, circuitPosition, stationElapsed } from "@/lib/circuits";
import { timerClock } from "@/lib/interval-timer";
import { deloadMinWeight, deloadSets } from "@/lib/cycles";
import { exerciseLabel } from "@/lib/exercise-catalog";
import { usePreferences } from "./PreferencesProvider";
import { AppHeader, Screen } from "./AppHeader";
import { SetPicker } from "./SetPicker";
import { Button } from "@/components/ui/button";

type Draft = { id?: string; round: number; station: number; reps: number; weight: number; seconds: number | null };

export function CircuitTraining({ trainingId, circuit, items, saved, deload, finished }: {
  trainingId: string; circuit: PlanCircuit; items: PlanExercise[]; saved: Awaited<ReturnType<typeof listTrainingSets>>; deload: boolean; finished: boolean;
}) {
  const { t, preferences } = usePreferences();
  const navigate = useNavigate(), qc = useQueryClient();
  const rounds = deload ? deloadSets(circuit.rounds) : circuit.rounds;
  const phases = useMemo(() => circuitTimeline(items.map((item) => ({ work_seconds: item.work_seconds ?? 45, rest_seconds: item.rest_seconds ?? 15 })), { rounds, round_rest_seconds: circuit.round_rest_seconds }), [items, rounds, circuit.round_rest_seconds]);
  const [elapsed, setElapsed] = useState(0), [running, setRunning] = useState(false), [busy, setBusy] = useState(false);
  const [sound, setSound] = useState(true), [audioError, setAudioError] = useState(false);
  const origin = useRef(0), boundary = useRef(0), audio = useRef<AudioContext | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>(() => Array.from({ length: rounds }, (_, r) => items.map((item, station) => {
    const row = saved.find((s) => s.circuit_id === circuit.id && s.exercise_id === item.exercise_id && s.set_number === r + 1);
    return { round: r + 1, station, reps: row?.reps ?? (item.duration_minutes ? 0 : item.target_reps), weight: Number(row?.weight ?? (item.duration_minutes ? 0 : deload ? deloadMinWeight(item.target_weight) : item.target_weight)), seconds: row ? Number(row.circuit_seconds ?? 0) : null, ...(row ? { id: row.id } : {}) };
  })).flat());
  const [editing, setEditing] = useState<{ index: number; focus: "reps" | "weight" } | null>(null);
  const position = circuitPosition(phases, elapsed);
  const activeItem = items[position.phase?.station ?? 0];
  const allSaved = drafts.every((draft) => !!draft.id);
  function beep() {
    const ctx = audio.current;
    if (!ctx || ctx.state !== "running") { setAudioError(true); return; }
    try {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.frequency.value = 880; gain.gain.setValueAtTime(0.15, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      osc.connect(gain); gain.connect(ctx.destination); osc.onended = () => { osc.disconnect(); gain.disconnect(); }; osc.start(); osc.stop(ctx.currentTime + 0.35);
      setAudioError(false);
    } catch { setAudioError(true); }
  }
  async function prepareAudio() { try { audio.current ??= new AudioContext(); await audio.current.resume(); if (audio.current.state !== "running") throw new Error("audio unavailable"); setAudioError(false); } catch { setAudioError(true); } }
  useEffect(() => () => { void audio.current?.close(); }, []);
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const next = circuitPosition(phases, Date.now() - origin.current);
      if (next.boundary > boundary.current) { boundary.current = next.boundary; if (sound) beep(); }
      setElapsed(Math.min(Date.now() - origin.current, next.total));
      if (next.done) setRunning(false);
    };
    tick(); const id = window.setInterval(tick, 100); return () => window.clearInterval(id);
  }, [running, phases, sound]);
  async function start() { if (sound) await prepareAudio(); origin.current = Date.now() - elapsed; setRunning(true); }
  const patch = (index: number, values: Partial<Draft>) => setDrafts((rows) => rows.map((row, i) => i === index ? { ...row, ...values } : row));
  async function save(index: number) {
    const draft = drafts[index], item = draft ? items[draft.station] : undefined;
    if (!draft || !item || busy || finished) return;
    const seconds = draft.seconds ?? stationElapsed(phases, elapsed, draft.round, draft.station);
    if (!draft.id && seconds <= 0) return;
    setBusy(true);
    try {
      if (draft.id) {
        const { error } = await supabase.from("training_sets").delete().eq("id", draft.id).eq("training_id", trainingId);
        if (error) throw new Error(error.message);
        setDrafts((rows) => rows.map((row, i) => { if (i !== index) return row; const { id: _id, ...rest } = row; return rest; }));
      } else {
        const { data, error } = await supabase.from("training_sets").insert({ training_id: trainingId, exercise_id: item.exercise_id, circuit_id: circuit.id, circuit_seconds: seconds, set_number: draft.round, reps: draft.reps, weight: draft.weight, ...(item.duration_minutes ? { duration_minutes: Math.max(0.001, seconds / 60) } : {}) }).select("id").single();
        if (error) throw new Error(error.message);
        patch(index, { id: data.id, seconds });
      }
      await Promise.all([qc.invalidateQueries({ queryKey: keys.trainingSets(trainingId) }), qc.invalidateQueries({ queryKey: keys.exerciseHistory(item.exercise_id) }), qc.invalidateQueries({ queryKey: keys.stats })]);
    } catch { toast.error(t("Could not save station. Please try again.")); } finally { setBusy(false); }
  }
  const edit = editing ? drafts[editing.index] : undefined;
  return <Screen>
    <AppHeader title={t("Circuit training")} back={{ to: "/train/$trainingId", params: { trainingId } }} />
    {deload ? <p className="mb-3 text-sm text-accent">{t("Deload: fewer rounds and reduced strength weights; station times stay unchanged.")}</p> : null}
    <div className="sticky top-2 z-10 mb-5 rounded-3xl border border-primary/40 bg-card p-4 shadow-lg">
      <p role="status" className="font-bold text-primary">{position.done ? t("Circuit complete") : `${t("Round")} ${position.phase?.round ?? 1}/${rounds} · ${t(position.phase?.kind === "work" ? "Work phase" : position.phase?.kind === "rest" ? "Station rest" : "Round rest")}`}</p>
      <p className="mt-1 break-words text-lg font-semibold">{position.done ? t("Save the values for each completed station below.") : exerciseLabel(activeItem?.exercises?.name ?? "", preferences.language)}</p>
      <div className="my-3 grid grid-cols-2 gap-3"><div><p className="text-xs text-muted-foreground">{t("Time remaining")}</p><div role="timer" aria-label={t("Time remaining")} className="font-display text-4xl font-bold tabular-nums">{timerClock(position.remaining, true)}</div></div><div><p className="text-xs text-muted-foreground">{t("Total time")}</p><div role="timer" aria-label={t("Total time")} className="font-display text-4xl font-bold tabular-nums">{timerClock(elapsed)}</div></div></div>
      <div className="flex flex-wrap gap-2"><Button disabled={position.done || finished} onClick={() => { if (running) { setElapsed(Math.min(Date.now() - origin.current, position.total)); setRunning(false); } else void start(); }}>{t(running ? "Stop" : elapsed ? "Continue" : "Start")}</Button><Button variant="secondary" disabled={running || busy || drafts.some((d) => !!d.id)} onClick={() => { setElapsed(0); boundary.current = 0; setDrafts((rows) => rows.map((row) => ({ ...row, seconds: null }))); }}>{t("Reset")}</Button></div>
      <label className="mt-2 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); if (e.target.checked) void prepareAudio(); }} />{t("Sound at each phase change")}</label>
      <Button size="sm" variant="ghost" onClick={async () => { await prepareAudio(); beep(); }}>{t("Test signal")}</Button>
      {audioError ? <p role="alert" className="text-sm text-destructive">{t("Sound is unavailable. Check your device volume and try Test signal.")}</p> : null}
    </div>
    <p className="mb-4 text-sm text-muted-foreground">{t("The clock changes stations automatically. It does not count repetitions or save values: enter reps and weight, then save each station. You can do this during pauses or afterwards.")}</p>
    <p className="mb-4 text-xs text-muted-foreground">{t("Keep this screen open. Leaving or reloading resets the clock and unsaved values; saved stations remain. A locked phone or background browser may delay signals.")}</p>
    <ol aria-label={t("Circuit rounds")} className="space-y-5">
      {Array.from({ length: rounds }, (_, r) => <li key={r} className="space-y-2"><h2 className="text-xl font-bold">{t("Round")} {r + 1}</h2>{drafts.map((draft, index) => {
        if (draft.round !== r + 1) return null;
        const item = items[draft.station]; if (!item) return null;
        const seconds = draft.seconds ?? stationElapsed(phases, elapsed, draft.round, draft.station);
        const stationEnd = phases.find((p) => p.kind === "work" && p.round === draft.round && p.station === draft.station)?.end ?? Infinity;
        const current = !position.done && position.phase?.round === draft.round && position.phase.station === draft.station;
        return <section key={index} aria-label={`${t("Round")} ${draft.round} · ${exerciseLabel(item.exercises?.name ?? "", preferences.language)}`} className={`rounded-2xl p-4 ${draft.id ? "bg-primary/10 ring-1 ring-primary/40" : "bg-card"} ${current ? "ring-2 ring-primary" : ""}`}>
          <h3 className="break-words text-lg font-semibold">{draft.station + 1}. {exerciseLabel(item.exercises?.name ?? "", preferences.language)}</h3>
          <p className="mb-3 text-sm text-muted-foreground">{t("Measured work time")}: {timerClock(seconds * 1000)} · {t("Target")}: {item.work_seconds} s</p>
          {!item.duration_minutes ? <div className="mb-3 grid grid-cols-2 gap-2">{(["reps", "weight"] as const).map((focus) => <Button key={focus} variant="secondary" disabled={!!draft.id || busy || finished} aria-label={`${t(focus === "reps" ? "Reps" : "Weight kg")} ${t("Round")} ${draft.round} ${draft.station + 1}`} onClick={() => setEditing({ index, focus })} className="h-16 justify-between"><span className="flex flex-col items-start"><span className="text-xs text-muted-foreground">{t(focus === "reps" ? "Reps" : "Weight kg")}</span><span className="text-2xl font-bold">{draft[focus]}</span></span><ChevronDown /></Button>)}</div> : null}
          <Button variant={draft.id ? "default" : "outline"} disabled={busy || finished || (!draft.id && (seconds <= 0 || (running && elapsed < stationEnd)))} onClick={() => save(index)}><Check />{t(draft.id ? "Undo" : "Save station")}</Button>
        </section>;
      })}</li>)}
    </ol>
    <Button className="mt-6 h-14 w-full" disabled={running || busy} onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId } })}>{t(allSaved ? "Circuit done" : "Back to training")}</Button>
    {editing && edit ? <SetPicker setNumber={edit.round} reps={edit.reps} weight={edit.weight} focus={editing.focus} onClose={() => setEditing(null)} onSave={(values) => { patch(editing.index, values); setEditing(null); }} /> : null}
  </Screen>;
}
