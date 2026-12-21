import { translate } from "@/lib/translations";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { Bar, BarChart, ComposedChart, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { keys, listExercises } from "@/lib/db";
import { exerciseSummaryPerTraining, improvementsPerTraining, formatDateTime, formatDuration, totalVolume, trainingsPerWeek, overallMetrics, overallTrainingPoints, type SetRow } from "@/lib/workout";
import { cardioMetrics, cardioProgress, loggedCardioMetrics, type CardioLog, type CardioMetric } from "@/lib/cardio";
import { exerciseLabel } from "@/lib/exercise-catalog";
import { AppHeader, Screen } from "@/components/app/AppHeader";

export const Route = createFileRoute("/_authenticated/stats")({
  validateSearch: z.object({ overall: z.string().optional() }),
  head: () => ({ meta: [{ title: "Statistics — RepLog" }, { name: "description", content: "Your training statistics." }, { property: "og:title", content: "Statistics — RepLog" }, { property: "og:description", content: "Your training statistics." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Stats,
});

async function loadStats() {
  const t = await supabase.from("trainings").select("id,started_at,finished_at").order("started_at", { ascending: false }).limit(500);
  const s = await supabase.from("training_sets").select("training_id,exercise_id,set_number,reps,weight,completed_at").is("duration_minutes", null).order("completed_at").limit(1000);
  if (t.error) throw new Error(t.error.message);
  if (s.error) throw new Error(s.error.message);
  const c = await supabase.from("training_sets").select("training_id,exercise_id,completed_at,duration_minutes,distance_km,avg_heart_rate,avg_watts").not("duration_minutes", "is", null).order("completed_at", { ascending: false }).limit(1000);
  if (c.error) throw new Error(c.error.message);
  const overall = await supabase.rpc("overall_training_progress");
  if (overall.error) throw new Error(overall.error.message);
  return { trainings: t.data, sets: s.data as SetRow[], cardio: c.data as CardioLog[], overall: overall.data };
}

function Stats() {
  const { t, preferences } = usePreferences();
  const data = useQuery({ queryKey: keys.stats, queryFn: loadStats });
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const overallMetric = overallMetrics.find((m) => m.id === search.overall) ?? overallMetrics[0];
  const overallPoints = overallTrainingPoints(data.data?.overall ?? [], preferences.language);
  const [ex, setEx] = useState("");
  const trainings = data.data?.trainings ?? [];
  const sets = data.data?.sets ?? [];
  const weekly = trainingsPerWeek(trainings.map((t) => t.started_at), 8);
  const exId = ex || exercises.data?.[0]?.id || "";
  const improvements = improvementsPerTraining(sets);
  const progress = exerciseSummaryPerTraining(sets, exId);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setHidden((h) => ({ ...h, [k]: !h[k] }));
  const cardio = data.data?.cardio ?? [];
  const [cardioEx, setCardioEx] = useState("");
  const [metric, setMetric] = useState<CardioMetric>("minutes");
  const cardioExercises = (exercises.data ?? []).filter((e) => cardio.some((row) => row.exercise_id === e.id));
  const cardioId = cardioExercises.some((e) => e.id === cardioEx) ? cardioEx : cardioExercises[0]?.id ?? "";
  const cardioPoints = cardioProgress(cardio, cardioId);
  const metrics = loggedCardioMetrics(cardioPoints);
  const shown = metrics.find((m) => m.id === metric) ?? metrics[0] ?? cardioMetrics[0];
  const card = "rounded-2xl bg-card p-4";
  return (
    <Screen>
      <AppHeader title={t("Statistics")} back={{ to: "/home" }} />
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[[t("Trainings"), trainings.length], [t("Sets"), sets.length], [t("Volume kg"), Math.round(totalVolume(sets))]].map(([l, v]) => (
          <div key={l} className={card}><div className="font-display text-3xl font-bold text-primary">{v}</div><div className="text-xs uppercase text-muted-foreground">{l}</div></div>
        ))}
      </div>
      <section aria-label={t("Overall progress")} className={`${card} mb-4`}>
        <h2 className="mb-2 text-lg font-bold uppercase">{t("Overall progress")}</h2>
        <p className="mb-3 text-sm text-muted-foreground">{t("All exercises combined, per completed training. Latest 500 sessions.")}</p>
        <div role="group" aria-label={t("Overall value")} className="mb-3 flex flex-wrap gap-2">
          {overallMetrics.map((m) => <button key={m.id} type="button" aria-pressed={overallMetric.id === m.id}
            onClick={() => void navigate({ search: (prev) => ({ ...prev, overall: m.id }), replace: true, resetScroll: false })}
            className={`min-h-11 rounded-full px-4 text-sm font-semibold ${overallMetric.id === m.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{t(m.label)}</button>)}
        </div>
        {data.isError ? <p role="alert" className="text-destructive">{t("Could not load statistics. Please try again.")}</p>
          : data.isPending ? <p role="status" className="text-muted-foreground">{t("Loading statistics…")}</p>
          : overallPoints.length ? <>
            <div className="h-56"><ResponsiveContainer><LineChart data={overallPoints}>
              <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
              <YAxis width={56} stroke="var(--muted-foreground)" fontSize={11} />
              <Tooltip contentStyle={{ background: "var(--card)", border: "none" }} />
              <Line dataKey={overallMetric.id} name={t(overallMetric.label)} stroke="var(--primary)" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart></ResponsiveContainer></div>
            <ul aria-label={t("Recent training totals")} className="mt-3 flex flex-col gap-1 text-sm">
              {overallPoints.slice(-5).reverse().map((p) => <li key={p.training_id} className="flex justify-between gap-3 border-t border-border pt-1">
                <span className="text-muted-foreground">{p.date}</span>
                <span className="text-right font-semibold">{p[overallMetric.id].toLocaleString(preferences.language, { maximumFractionDigits: 1 })} {overallMetric.unit || t(overallMetric.label)}</span>
              </li>)}
            </ul>
          </> : <p className="text-muted-foreground">{t("Finish a training to see your overall progress here.")}</p>}
        <p className="mt-3 text-xs text-muted-foreground">{t("Volume = repetitions × weight across all strength sets. Different exercises and deload weeks change the totals; a lower value does not automatically mean less progress. Cardio time includes warm-up and cool-down.")}</p>
      </section>
      <section className={`${card} mb-4`}>
        <h2 className="mb-2 text-lg font-bold uppercase">{t("Improvements")}</h2>
        {improvements.length ? (
          <div className="h-40"><ResponsiveContainer><BarChart data={improvements}><XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} /><YAxis allowDecimals={false} width={24} stroke="var(--muted-foreground)" fontSize={11} /><Tooltip contentStyle={{ background: "var(--card)", border: "none" }} /><Bar dataKey="improvements" name={t("Improvements")} fill="var(--accent)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        ) : <p className="text-muted-foreground">{t("No data yet.")}</p>}
      </section>
      <section className={`${card} mb-4`}>
        <h2 className="mb-2 text-lg font-bold uppercase">{t("Exercise progress")}</h2>
        <select aria-label={t("Exercise")} value={exId} onChange={(e) => setEx(e.target.value)} className="mb-3 h-11 w-full rounded-lg bg-muted px-3">
          {exercises.data?.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
        {progress.length ? (
          <div className="h-64"><ResponsiveContainer><ComposedChart data={progress}>
            <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
            <YAxis yAxisId="count" allowDecimals={false} width={28} stroke="var(--muted-foreground)" fontSize={11} />
            <YAxis yAxisId="kg" orientation="right" width={36} stroke="var(--accent)" fontSize={11} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "none" }} />
            <Legend wrapperStyle={{ fontSize: 12, cursor: "pointer" }} onClick={(e) => toggle(String(e.dataKey))} />
            <Bar yAxisId="count" dataKey="sets" name={t("Sets")} fill="var(--muted-foreground)" fillOpacity={0.5} radius={[6, 6, 0, 0]} hide={!!hidden["sets"]} />
            <Line yAxisId="count" dataKey="avgReps" name={t("Reps (avg)")} stroke="var(--primary)" strokeWidth={3} hide={!!hidden["avgReps"]} />
            <Line yAxisId="kg" dataKey="maxWeight" name={t("Weight (kg)")} stroke="var(--accent)" strokeWidth={3} hide={!!hidden["maxWeight"]} />
          </ComposedChart></ResponsiveContainer></div>
        ) : <p className="text-muted-foreground">{t("No data yet.")}</p>}
      </section>
      <section aria-label={t("Cardio progress")} className={`${card} mb-4`}>
        <h2 className="mb-2 text-lg font-bold uppercase">{t("Cardio progress")}</h2>
        {cardioPoints.length ? <>
          <select aria-label={t("Cardio activity")} value={cardioId} onChange={(e) => setCardioEx(e.target.value)} className="mb-3 h-11 w-full rounded-lg bg-muted px-3">
            {cardioExercises.map((e) => <option key={e.id} value={e.id}>{exerciseLabel(e.name, preferences.language)}</option>)}
          </select>
          <div role="group" aria-label={t("Value")} className="mb-3 flex flex-wrap gap-2">
            {metrics.map((m) => <button key={m.id} type="button" aria-pressed={shown.id === m.id} onClick={() => setMetric(m.id)}
              className={`min-h-11 rounded-full px-4 text-sm font-semibold ${shown.id === m.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{t(m.label)}</button>)}
          </div>
          <div className="h-56"><ResponsiveContainer><LineChart data={cardioPoints}>
            <XAxis dataKey="date" stroke="var(--muted-foreground)" fontSize={11} />
            <YAxis width={40} domain={["auto", "auto"]} stroke="var(--muted-foreground)" fontSize={11} />
            <Tooltip contentStyle={{ background: "var(--card)", border: "none" }} />
            <Line dataKey={shown.id} name={t(shown.label)} stroke="var(--primary)" strokeWidth={3} connectNulls dot={{ r: 4 }} />
          </LineChart></ResponsiveContainer></div>
          <ul aria-label={t("Cardio sessions")} className="mt-3 flex flex-col gap-1 text-sm">
            {cardioPoints.slice(-5).reverse().map((p, i) => <li key={i} className="flex justify-between gap-3 border-t border-border pt-1">
              <span className="text-muted-foreground">{p.date}</span>
              <span className="text-right font-semibold">{[`${p.minutes} min`, p.km !== null ? `${p.km} km` : null, p.kmh !== null ? `${p.kmh} km/h` : null, p.bpm !== null ? `${p.bpm} bpm` : null, p.watts !== null ? `${p.watts} W` : null].filter(Boolean).join(" · ")}</span>
            </li>)}
          </ul>
        </> : <p className="text-muted-foreground">{t("No cardio logged yet. Finish a cardio activity in a training to see your progress here.")}</p>}
      </section>
      <section className={`${card} mb-4`}>
        <h2 className="mb-2 text-lg font-bold uppercase">{t("Trainings per week")}</h2>
        <div className="h-40"><ResponsiveContainer><BarChart data={weekly}><XAxis dataKey="week" stroke="var(--muted-foreground)" fontSize={11} /><YAxis allowDecimals={false} width={24} stroke="var(--muted-foreground)" fontSize={11} /><Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
      </section>
      <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{t("History")}</h2>
      <ul className="flex flex-col gap-2">
        {trainings.map((training) => {
          const ts = sets.filter((s) => s.training_id === training.id);
          return <li key={training.id} className={card}><div className="font-semibold">{formatDateTime(training.started_at)}</div><div className="text-sm text-muted-foreground">{translate(preferences.language, formatDuration(training.started_at, training.finished_at))} · {ts.length} {t("sets")} · {Math.round(totalVolume(ts))} kg</div></li>;
        })}
      </ul>
    </Screen>
  );
}
