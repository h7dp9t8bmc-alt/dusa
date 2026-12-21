import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { currentWeek, goalInfo, totalWeeks } from "@/lib/cycles";
import { createCycle, keys, listCycles } from "@/lib/db";

export const Route = createFileRoute("/_authenticated/cycles/")({
  head: () => ({ meta: [
    { title: "Training cycles — RepLog" }, { name: "description", content: "Plan macrocycles, mesocycles and deload weeks." },
    { property: "og:title", content: "Training cycles — RepLog" }, { property: "og:description", content: "Plan macrocycles, mesocycles and deload weeks." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Cycles,
});

const field = "h-14 w-full min-w-0 rounded-2xl border border-input bg-card px-4 text-lg outline-hidden focus:ring-2 focus:ring-ring";

function formatDay(date: Date | null, language: string, year = true) {
  return date ? date.toLocaleDateString(language === "de" ? "de-DE" : "en-GB", { day: "2-digit", month: "2-digit", ...(year ? { year: "numeric" } : {}) }) : "";
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function Cycles() {
  const { t, preferences } = usePreferences();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [name, setName] = useState("");
  const [start, setStart] = useState(todayIso);
  const cycles = useQuery({ queryKey: keys.cycles, queryFn: listCycles });
  const add = useMutation({
    mutationFn: createCycle,
    onSuccess: (c) => { qc.invalidateQueries({ queryKey: keys.cycles }); navigate({ to: "/cycles/$cycleId", params: { cycleId: c.id } }); },
    onError: () => toast.error(t("Could not save the cycle. Please try again.")),
  });
  const today = new Date();
  return <Screen>
    <AppHeader title={t("Training cycles")} back={{ to: "/plans" }} />
    <p className="mb-4 text-sm text-muted-foreground">{t("A macrocycle is your long-term plan over 6 to 12 months. It is made of phases (mesocycles) of 4 to 8 weeks; every week is a microcycle.")}</p>
    <form onSubmit={(e) => {
      e.preventDefault();
      if (!name.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(start)) { toast.error(t("Please enter a name and a start date.")); return; }
      add.mutate({ name: name.trim().slice(0, 80), start_date: start });
    }} className="mb-6 flex flex-col gap-3">
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t("New cycle name")} aria-label={t("New cycle name")} className={field} />
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">{t("Start date")}</span>
        <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className={field} />
      </label>
      <button disabled={add.isPending} className="h-14 rounded-2xl bg-primary px-5 font-bold uppercase text-primary-foreground disabled:opacity-70">{t("Create")}</button>
    </form>
    {cycles.isError ? <p role="alert">{t("Something went wrong")} <button className="underline" onClick={() => cycles.refetch()}>{t("Try again")}</button></p> : null}
    <ul className="flex flex-col gap-3">
      {cycles.data?.map((c) => {
        const week = currentWeek(c.start_date, c.phases, today);
        const begun = c.start_date <= todayIso();
        return <li key={c.id}>
          <Link to="/cycles/$cycleId" params={{ cycleId: c.id }} className="block rounded-2xl bg-card p-4">
            <span className="block truncate font-display text-2xl font-bold uppercase">{c.name}</span>
            <span className="block text-sm text-muted-foreground">{t("from")} {formatDay(new Date(`${c.start_date}T00:00:00`), preferences.language)} · {totalWeeks(c.phases)} {t("weeks")}</span>
            <span className={`block text-sm font-semibold ${week ? "text-primary" : "text-muted-foreground"}`}>
              {week ? `${t(goalInfo[week.goal].label)} · ${t("Week")} ${week.weekInPhase} ${t("of")} ${week.phaseWeeks}${week.deload ? ` · ${t("Deload week")}` : ""}` : c.phases.length === 0 || !begun ? t("Not started yet") : t("Finished")}
            </span>
          </Link>
        </li>;
      })}
    </ul>
    {cycles.data?.length === 0 ? <p className="text-muted-foreground">{t("No cycles yet.")}</p> : null}
  </Screen>;
}
