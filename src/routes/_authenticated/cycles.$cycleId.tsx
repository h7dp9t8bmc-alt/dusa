import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { DeloadRules } from "@/components/app/CycleBanner";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { currentWeek, cycleWeeks, deloadIntervals, goalInfo, goals, macroLength, PHASE_WEEKS_MAX, PHASE_WEEKS_MIN, phaseSchema, totalWeeks, weekStartDate, type Goal } from "@/lib/cycles";
import { addCyclePhase, deleteCycle, deleteCyclePhase, keys, listCycles, type Cycle } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/cycles/$cycleId")({
  head: () => ({ meta: [
    { title: "Training cycle — RepLog" }, { name: "description", content: "Phases, weeks and deload weeks of a training cycle." },
    { property: "og:title", content: "Training cycle — RepLog" }, { property: "og:description", content: "Phases, weeks and deload weeks of a training cycle." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CyclePage,
});

function CyclePage() {
  const { t } = usePreferences();
  const { cycleId } = Route.useParams();
  const cycles = useQuery({ queryKey: keys.cycles, queryFn: listCycles });
  const cycle = cycles.data?.find((c) => c.id === cycleId);
  if (cycle) return <CycleDetail cycle={cycle} />;
  return <Screen>
    <AppHeader title={t("Training cycles")} back={{ to: "/cycles" }} />
    {cycles.isError ? <p role="alert">{t("Something went wrong")} <button className="underline" onClick={() => cycles.refetch()}>{t("Try again")}</button></p>
      : cycles.isLoading ? <p className="text-muted-foreground">{t("Loading…")}</p> : <p>{t("Cycle not found.")}</p>}
  </Screen>;
}

function CycleDetail({ cycle }: { cycle: Cycle }) {
  const { t, preferences } = usePreferences();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [goal, setGoal] = useState<Goal>("hypertrophy");
  const [weeks, setWeeks] = useState(5);
  const [every, setEvery] = useState<4 | 5>(5);
  const deloadEvery = every > weeks ? 4 : every;
  const refresh = () => qc.invalidateQueries({ queryKey: keys.cycles });
  const failed = () => toast.error(t("Could not save the cycle. Please try again."));
  const add = useMutation({
    mutationFn: () => addCyclePhase(cycle.id, (cycle.phases.at(-1)?.position ?? -1) + 1, phaseSchema.parse({ goal, weeks, deload_every: deloadEvery })),
    onSuccess: refresh, onError: failed,
  });
  const removePhase = useMutation({ mutationFn: deleteCyclePhase, onSuccess: refresh, onError: failed });
  const removeCycle = useMutation({
    mutationFn: () => deleteCycle(cycle.id),
    onSuccess: () => { refresh(); navigate({ to: "/cycles", replace: true }); }, onError: failed,
  });

  const all = cycleWeeks(cycle.phases);
  const total = totalWeeks(cycle.phases);
  const now = currentWeek(cycle.start_date, cycle.phases, new Date());
  const day = (week: number, offset = 0) => {
    const d = weekStartDate(cycle.start_date, week);
    if (d) d.setDate(d.getDate() + offset);
    return d ? d.toLocaleDateString(preferences.language === "de" ? "de-DE" : "en-GB", { day: "2-digit", month: "2-digit", year: "2-digit" }) : "";
  };
  const length = macroLength(total);

  return <Screen>
    <AppHeader title={cycle.name} back={{ to: "/cycles" }} />
    <section aria-label={t("Macrocycle")} className="mb-6 rounded-2xl bg-card p-4">
      <p className="text-xs font-bold uppercase text-muted-foreground">{t("Macrocycle")}</p>
      <p className="font-display text-2xl font-bold uppercase">{t("Planned so far")}: {total} {t("weeks")}</p>
      <p className="text-sm text-muted-foreground">{t("Start date")}: {day(1)}{total ? ` – ${day(total, 6)}` : ""}</p>
      <p className={`mt-2 text-sm ${length === "ok" ? "text-primary" : "text-muted-foreground"}`}>
        {t("A macrocycle lasts 6 to 12 months, that is 26 to 52 weeks.")}{length === "long" ? ` ${t("This is longer than 12 months.")}` : ""}
      </p>
    </section>

    <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{t("Phases (mesocycles)")}</h2>
    {cycle.phases.length === 0 ? <p className="mb-4 rounded-2xl bg-card p-4 text-muted-foreground">{t("No phases yet. Add your first phase below.")}</p> : null}
    <ol className="mb-6 flex flex-col gap-3">
      {cycle.phases.map((phase, index) => {
        const info = goalInfo[phase.goal];
        const phaseWeeks = all.filter((w) => w.phaseIndex === index);
        const deloads = phaseWeeks.filter((w) => w.deload).map((w) => w.weekInPhase);
        return <li key={phase.id} data-testid={`phase-${index + 1}`} className="rounded-2xl bg-card p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold uppercase text-muted-foreground">{t("Phase")} {index + 1}</p>
              <p className="break-words font-display text-2xl font-bold uppercase leading-tight">{t(info.label)}</p>
              <p className="text-sm text-muted-foreground">{phase.weeks} {t("weeks")} · {info.minReps}–{info.maxReps} {t("reps")}</p>
              <p className="text-sm text-muted-foreground">{deloads.length ? `${t("Deload in week")} ${deloads.join(", ")}` : t("No deload")}</p>
            </div>
            <button aria-label={`${t("Remove phase")} ${index + 1}`} disabled={removePhase.isPending} onClick={() => removePhase.mutate(phase.id)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground disabled:opacity-60"><Trash2 className="h-5 w-5" /></button>
          </div>
          <p className="mb-1 mt-3 text-xs font-bold uppercase text-muted-foreground">{t("Weeks (microcycles)")}</p>
          <ul className="flex flex-col gap-1">
            {phaseWeeks.map((w) => {
              const current = now?.number === w.number;
              return <li key={w.number} className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-xl px-3 py-2 text-sm ${current ? "bg-primary/15 ring-1 ring-primary/50" : w.deload ? "bg-accent/10" : "bg-secondary/50"}`}>
                <span className="min-w-0">{t("Week")} {w.weekInPhase} · {day(w.number)} – {day(w.number, 6)}</span>
                <span className="flex shrink-0 gap-2 font-bold uppercase">
                  {w.deload ? <span className="text-accent">{t("Deload")}</span> : null}
                  {current ? <span className="text-primary">{t("This week")}</span> : null}
                </span>
              </li>;
            })}
          </ul>
        </li>;
      })}
    </ol>

    <form onSubmit={(e) => { e.preventDefault(); add.mutate(); }} className="mb-6 flex flex-col gap-3 rounded-2xl border border-border p-4">
      <h2 className="text-lg font-bold uppercase">{t("Add phase")}</h2>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">{t("Goal")}</span>
        <Select value={goal} onValueChange={(v) => { const g = goals.find((x) => x === v); if (g) setGoal(g); }}>
          <SelectTrigger aria-label={t("Goal")} className="h-12 rounded-2xl bg-card"><SelectValue /></SelectTrigger>
          <SelectContent>{goals.map((g) => <SelectItem key={g} value={g}>{t(goalInfo[g].label)} ({goalInfo[g].minReps}–{goalInfo[g].maxReps} {t("reps")})</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-semibold">{t("Length")}</span>
          <Select value={String(weeks)} onValueChange={(v) => setWeeks(Number(v))}>
            <SelectTrigger aria-label={t("Length")} className="h-12 rounded-2xl bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{Array.from({ length: PHASE_WEEKS_MAX - PHASE_WEEKS_MIN + 1 }, (_, i) => i + PHASE_WEEKS_MIN).map((n) => <SelectItem key={n} value={String(n)}>{n} {t("weeks")}</SelectItem>)}</SelectContent>
          </Select>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm font-semibold">{t("Deload")}</span>
          <Select value={String(deloadEvery)} onValueChange={(v) => setEvery(v === "4" ? 4 : 5)}>
            <SelectTrigger aria-label={t("Deload")} className="h-12 rounded-2xl bg-card"><SelectValue /></SelectTrigger>
            <SelectContent>{deloadIntervals.map((n) => <SelectItem key={n} value={String(n)} disabled={n > weeks}>{t(n === 4 ? "Every 4th week" : "Every 5th week")}</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <button disabled={add.isPending} className="h-14 rounded-2xl bg-primary font-bold uppercase text-primary-foreground disabled:opacity-70">{t("Add phase")}</button>
    </form>

    <section className="mb-6 rounded-2xl bg-card p-4">
      <h2 className="mb-2 text-lg font-bold uppercase">{t("Deload rules")}</h2>
      <DeloadRules />
    </section>

    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button className="h-12 w-full rounded-2xl border border-destructive text-sm font-bold uppercase text-destructive">{t("Delete cycle")}</button>
      </AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle>{t("Delete this cycle?")}</AlertDialogTitle>
          <AlertDialogDescription>{t("The cycle and all its phases will be deleted. Your plans and trainings stay.")}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={() => removeCycle.mutate()}>{t("Delete")}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </Screen>;
}
