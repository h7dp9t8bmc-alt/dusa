import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CalendarRange } from "lucide-react";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { activeWeek, goalInfo, weekStartDate } from "@/lib/cycles";
import { keys, listCycles } from "@/lib/db";

/** The running cycle and its current week, for screens that adapt to the phase. */
export function useCycleWeek() {
  const cycles = useQuery({ queryKey: keys.cycles, queryFn: listCycles });
  const active = cycles.data ? activeWeek(cycles.data, new Date()) : null;
  /** First day of the running deload week; null outside a deload week. */
  const deloadFrom = active?.week.deload ? weekStartDate(active.cycle.start_date, active.week.number) : null;
  return { loading: cycles.isLoading, active, deloadFrom };
}

export function DeloadRules() {
  const { t } = usePreferences();
  return <ul className="list-disc space-y-1 pl-5 text-sm">
    <li>{t("Half the sets, rounded up: 3 become 2, 5 become 3, 7 become 4.")}</li>
    <li>{t("Up to 10 % less weight.")}</li>
    <li>{t("End every set with 3 to 5 reps in reserve, never train to failure.")}</li>
    <li>{t("Do not try new exercises.")}</li>
  </ul>;
}

/** Shows the current phase, week and rep range; in a deload week also the deload rules. */
export function CycleBanner() {
  const { t } = usePreferences();
  const { active } = useCycleWeek();
  if (!active) return null;
  const { cycle, week } = active;
  const goal = goalInfo[week.goal];
  return <Link to="/cycles/$cycleId" params={{ cycleId: cycle.id }} data-testid="cycle-banner"
    className={`mb-4 block rounded-2xl p-4 ${week.deload ? "border border-accent/50 bg-accent/10" : "bg-card"}`}>
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
      <CalendarRange className="h-7 w-7 shrink-0 text-accent" />
      <div className="min-w-0">
        <p className="truncate text-xs font-bold uppercase text-muted-foreground">{cycle.name}</p>
        <p className="font-display text-xl font-bold uppercase leading-tight">{t(goal.label)} · {t("Week")} {week.weekInPhase} {t("of")} {week.phaseWeeks}</p>
        <p className="text-sm text-muted-foreground">{goal.minReps}–{goal.maxReps} {t("reps")}</p>
      </div>
    </div>
    {week.deload ? <div className="mt-3 border-t border-accent/30 pt-3">
      <p className="mb-1 text-sm font-bold uppercase text-accent">{t("Deload week")}</p>
      <DeloadRules />
      <p className="mt-2 text-sm font-semibold">{t("The app applies this for you: fewer sets and 10 % less weight are already filled in.")}</p>
    </div> : null}
  </Link>;
}
