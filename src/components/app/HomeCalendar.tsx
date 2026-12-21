import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { toast } from "sonner";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { isoDay, monthGrid, parseDay, planColorValue, repeatDays, toPlanColor } from "@/lib/calendar";
import { activeWeek, goalInfo, totalWeeks } from "@/lib/cycles";
import { addPlanDays, deletePlanDay, keys, listCycles, listPlanDays, listPlans, type Plan } from "@/lib/db";

function Dot({ plan, className = "h-2.5 w-2.5" }: { plan: Plan | undefined; className?: string }) {
  return <span aria-hidden className={`shrink-0 rounded-full ${className}`} style={{ backgroundColor: planColorValue[toPlanColor(plan?.color)] }} />;
}

/** Home calendar: a narrow bar that opens a month view where plans are put on days. */
export function HomeCalendar() {
  const { t, preferences } = usePreferences();
  const locale = preferences.language === "de" ? "de-DE" : "en-GB";
  const qc = useQueryClient();
  const now = new Date();
  const today = isoDay(now);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [months, setMonths] = useState(false);
  const [selected, setSelected] = useState(today);
  const [planId, setPlanId] = useState("");
  const [repeat, setRepeat] = useState("1");

  const grid = useMemo(() => monthGrid(view.year, view.month), [view.year, view.month]);
  const from = grid[0]?.[0] ?? today;
  const to = grid[5]?.[6] ?? today;
  const plans = useQuery({ queryKey: keys.plans, queryFn: listPlans });
  const cycles = useQuery({ queryKey: keys.cycles, queryFn: listCycles });
  const todays = useQuery({ queryKey: keys.planDays(today, today), queryFn: () => listPlanDays(today, today) });
  const days = useQuery({ queryKey: keys.planDays(from, to), queryFn: () => listPlanDays(from, to), enabled: open });

  const planById = useMemo(() => new Map((plans.data ?? []).map((p) => [p.id, p])), [plans.data]);
  const byDay = useMemo(() => {
    const map = new Map<string, { id: string; plan: Plan }[]>();
    for (const d of days.data ?? []) {
      const plan = planById.get(d.plan_id);
      if (plan) map.set(d.day, [...(map.get(d.day) ?? []), { id: d.id, plan }]);
    }
    return map;
  }, [days.data, planById]);
  const weekOf = (day: string) => cycles.data ? activeWeek(cycles.data, parseDay(day)) : null;

  const refresh = () => qc.invalidateQueries({ queryKey: keys.planDaysAll });
  const failed = () => toast.error(t("Could not save the calendar. Please try again."));
  const add = useMutation({ mutationFn: (input: { planId: string; days: string[] }) => addPlanDays(input.planId, input.days), onSuccess: refresh, onError: failed });
  const remove = useMutation({ mutationFn: deletePlanDay, onSuccess: refresh, onError: failed });

  const todayPlans = (todays.data ?? []).flatMap((d) => { const p = planById.get(d.plan_id); return p ? [p] : []; });
  const long = (day: string) => parseDay(day).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const step = (by: number) => setView((v) => {
    if (months) return { ...v, year: v.year + by };
    const d = new Date(v.year, v.month + by, 1);
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  const selectedWeek = weekOf(selected);
  const selectedPlans = byDay.get(selected) ?? [];
  const chosenPlan = planById.get(planId)?.id ?? plans.data?.[0]?.id ?? "";
  const cycleWeeksLeft = selectedWeek ? totalWeeks(selectedWeek.cycle.phases) - selectedWeek.week.number + 1 : 0;
  const repeatValue = repeat === "cycle" && !selectedWeek ? "1" : repeat;

  return <section aria-label={t("Calendar")} className="rounded-3xl bg-card">
    <button type="button" aria-expanded={open} aria-controls="home-calendar-panel" aria-label={t(open ? "Close calendar" : "Open calendar")} onClick={() => setOpen((o) => !o)}
      className="grid min-h-16 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-3xl px-5 py-3 text-left active:scale-[0.99]">
      <CalendarDays className="h-7 w-7 shrink-0 text-accent" />
      <span className="min-w-0">
        <span className="block truncate font-display text-xl font-bold uppercase leading-tight">{t("Calendar")} · {now.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short" })}</span>
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {todayPlans.length ? todayPlans.map((p) => <span key={p.id} className="flex min-w-0 items-center gap-1.5"><Dot plan={p} /><span className="truncate">{p.name}</span></span>) : t("Nothing planned today")}
        </span>
      </span>
      <ChevronDown className={`h-6 w-6 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`} />
    </button>

    {/* Always mounted so it can slide: the grid row animates between 0fr and 1fr. */}
    <div id="home-calendar-panel" inert={!open} data-open={open}
      className={`grid transition-[grid-template-rows,opacity,visibility] duration-300 ease-out motion-reduce:transition-none ${open ? "visible grid-rows-[1fr] opacity-100" : "invisible grid-rows-[0fr] opacity-0"}`}>
      <div className="min-h-0 overflow-hidden"><div className="border-t border-border px-4 pb-5 pt-4">
      <div className="mb-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
        <button type="button" aria-label={t(months ? "Previous year" : "Previous month")} onClick={() => step(-1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"><ChevronLeft className="h-5 w-5" /></button>
        <button type="button" aria-label={t("Choose month and year")} aria-pressed={months} onClick={() => setMonths((m) => !m)} className="h-11 truncate rounded-full font-display text-xl font-bold uppercase">
          {months ? view.year : new Date(view.year, view.month, 1).toLocaleDateString(locale, { month: "long", year: "numeric" })}
        </button>
        <button type="button" aria-label={t(months ? "Next year" : "Next month")} onClick={() => step(1)} className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary"><ChevronRight className="h-5 w-5" /></button>
      </div>

      {months ? <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 12 }, (_, m) => {
          const current = m === now.getMonth() && view.year === now.getFullYear();
          return <button key={m} type="button" onClick={() => { setView((v) => ({ ...v, month: m })); setMonths(false); }}
            className={`h-12 rounded-2xl text-sm font-bold uppercase ${m === view.month ? "bg-primary text-primary-foreground" : current ? "bg-secondary text-primary" : "bg-secondary"}`}>
            {new Date(view.year, m, 1).toLocaleDateString(locale, { month: "long" })}
          </button>;
        })}
      </div> : <>
        <div className="mb-1 grid grid-cols-7 text-center text-xs font-semibold uppercase text-muted-foreground">
          {(grid[0] ?? []).map((day) => <span key={day}>{parseDay(day).toLocaleDateString(locale, { weekday: "short" })}</span>)}
        </div>
        <div className="grid grid-cols-7 gap-1" data-testid="calendar-days">
          {grid.flat().map((day) => {
            const date = parseDay(day);
            const inMonth = date.getMonth() === view.month;
            const entries = byDay.get(day) ?? [];
            const week = weekOf(day);
            const label = `${long(day)}${entries.length ? `, ${entries.map((e) => e.plan.name).join(", ")}` : ""}${week?.week.deload ? `, ${t("Deload week")}` : ""}`;
            return <button key={day} type="button" aria-label={label} aria-pressed={day === selected} data-day={day} onClick={() => setSelected(day)}
              className={`relative flex h-12 flex-col items-center justify-start overflow-hidden rounded-xl pt-1 text-sm ${day === selected ? "bg-primary/20 ring-2 ring-primary" : day === today ? "ring-1 ring-primary/70" : ""} ${inMonth ? "" : "text-muted-foreground/50"}`}>
              <span className={day === today ? "font-bold text-primary" : "font-semibold"}>{date.getDate()}</span>
              <span className="mt-0.5 flex h-2.5 items-center gap-0.5">{entries.slice(0, 3).map((e) => <Dot key={e.id} plan={e.plan} className="h-2 w-2" />)}</span>
              {week ? <span aria-hidden className={`absolute inset-x-1 bottom-1 h-1 rounded-full ${week.week.deload ? "bg-accent" : "bg-muted-foreground/40"}`} /> : null}
            </button>;
          })}
        </div>

        <div className="mt-4 rounded-2xl bg-background p-4" data-testid="calendar-day-panel">
          <p className="font-display text-xl font-bold uppercase leading-tight">{long(selected)}</p>
          {selectedWeek ? <p className={`mt-1 text-sm ${selectedWeek.week.deload ? "font-semibold text-accent" : "text-muted-foreground"}`}>
            {selectedWeek.cycle.name}: {t(goalInfo[selectedWeek.week.goal].label)} · {t("Week")} {selectedWeek.week.weekInPhase} {t("of")} {selectedWeek.week.phaseWeeks}{selectedWeek.week.deload ? ` · ${t("Deload week")}` : ""}
          </p> : null}
          {selectedPlans.length ? <ul className="mt-3 flex flex-col gap-2">
            {selectedPlans.map((e) => <li key={e.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl bg-card px-3 py-2">
              <Dot plan={e.plan} className="h-3.5 w-3.5" />
              <span className="truncate font-semibold">{e.plan.name}</span>
              <button type="button" aria-label={`${t("Remove from this day")}: ${e.plan.name}`} disabled={remove.isPending} onClick={() => remove.mutate(e.id)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary disabled:opacity-60"><X className="h-4 w-4" /></button>
            </li>)}
          </ul> : <p className="mt-3 text-sm text-muted-foreground">{t("Nothing planned")}</p>}

          {plans.data?.length ? <form className="mt-4 flex flex-col gap-3" onSubmit={(e) => {
            e.preventDefault();
            if (!chosenPlan) return;
            add.mutate({ planId: chosenPlan, days: repeatDays(selected, repeatValue === "cycle" ? cycleWeeksLeft : Number(repeatValue)) });
          }}>
            <p className="text-sm font-bold uppercase text-muted-foreground">{t("Plan this day")}</p>
            <Select value={chosenPlan} onValueChange={setPlanId}>
              <SelectTrigger aria-label={t("Training plan")} className="h-12 rounded-2xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>{plans.data.map((p) => <SelectItem key={p.id} value={p.id}><span className="flex items-center gap-2"><Dot plan={p} /><span className="truncate">{p.name}</span></span></SelectItem>)}</SelectContent>
            </Select>
            <Select value={repeatValue} onValueChange={setRepeat}>
              <SelectTrigger aria-label={t("Repeat")} className="h-12 rounded-2xl bg-card"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1">{t("Only this day")}</SelectItem>
                <SelectItem value="4">{t("Weekly for 4 weeks")}</SelectItem>
                <SelectItem value="8">{t("Weekly for 8 weeks")}</SelectItem>
                <SelectItem value="12">{t("Weekly for 12 weeks")}</SelectItem>
                {selectedWeek ? <SelectItem value="cycle">{t("Weekly until the cycle ends")}</SelectItem> : null}
              </SelectContent>
            </Select>
            <button disabled={add.isPending} className="h-12 rounded-2xl bg-primary font-bold uppercase text-primary-foreground disabled:opacity-70">{t("Add to calendar")}</button>
          </form> : plans.data ? <p className="mt-4 text-sm text-muted-foreground">{t("No plans yet. Create one under Plan training.")}</p> : null}
        </div>
      </>}
      </div></div>
    </div>
  </section>;
}
