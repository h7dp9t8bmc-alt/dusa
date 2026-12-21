import { translate } from "@/lib/translations";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Bar, BarChart, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { keys, listExercises } from "@/lib/db";
import { exerciseSummaryPerTraining, improvementsPerTraining, formatDateTime, formatDuration, totalVolume, trainingsPerWeek, type SetRow } from "@/lib/workout";
import { AppHeader, Screen } from "@/components/app/AppHeader";

export const Route = createFileRoute("/_authenticated/stats")({
  head: () => ({ meta: [{ title: "Statistics — RepLog" }, { name: "description", content: "Your training statistics." }, { property: "og:title", content: "Statistics — RepLog" }, { property: "og:description", content: "Your training statistics." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Stats,
});

async function loadStats() {
  const t = await supabase.from("trainings").select("id,started_at,finished_at").order("started_at", { ascending: false }).limit(500);
  const s = await supabase.from("training_sets").select("training_id,exercise_id,set_number,reps,weight,completed_at").is("duration_minutes", null).order("completed_at").limit(1000);
  if (t.error) throw new Error(t.error.message);
  if (s.error) throw new Error(s.error.message);
  return { trainings: t.data, sets: s.data as SetRow[] };
}

function Stats() {
  const { t, preferences } = usePreferences();
  const data = useQuery({ queryKey: keys.stats, queryFn: loadStats });
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const [ex, setEx] = useState("");
  const trainings = data.data?.trainings ?? [];
  const sets = data.data?.sets ?? [];
  const weekly = trainingsPerWeek(trainings.map((t) => t.started_at), 8);
  const exId = ex || exercises.data?.[0]?.id || "";
  const improvements = improvementsPerTraining(sets);
  const progress = exerciseSummaryPerTraining(sets, exId);
  const [hidden, setHidden] = useState<Record<string, boolean>>({});
  const toggle = (k: string) => setHidden((h) => ({ ...h, [k]: !h[k] }));
  const card = "rounded-2xl bg-card p-4";
  return (
    <Screen>
      <AppHeader title={t("Statistics")} back={{ to: "/home" }} />
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[[t("Trainings"), trainings.length], [t("Sets"), sets.length], [t("Volume kg"), Math.round(totalVolume(sets))]].map(([l, v]) => (
          <div key={l} className={card}><div className="font-display text-3xl font-bold text-primary">{v}</div><div className="text-xs uppercase text-muted-foreground">{l}</div></div>
        ))}
      </div>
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
