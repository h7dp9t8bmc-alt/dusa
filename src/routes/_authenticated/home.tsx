import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, ClipboardList, HeartPulse, Play, RotateCcw, Timer } from "lucide-react";
import { useState } from "react";
import { AppMenu } from "@/components/app/AppMenu";
import { LayoutEditor } from "@/components/app/LayoutEditor";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { widgetIds, widgetNames, type Widget } from "@/lib/preferences";
import { toast } from "sonner";
import { getOpenTraining, keys, startTraining } from "@/lib/db";
import { formatDateTime } from "@/lib/workout";
import { Screen } from "@/components/app/AppHeader";
import { OneRepMaxCalculator } from "@/components/app/OneRepMaxCalculator";
import { HomeCalendar } from "@/components/app/HomeCalendar";
import { HomeTimer } from "@/components/app/HomeTimer";

export const Route = createFileRoute("/_authenticated/home")({
  validateSearch: (s: Record<string, unknown>): { customize?: boolean } => s["customize"] === true || s["customize"] === "true" ? { customize: true } : {},
  head: () => ({
    meta: [
      { title: "Home — RepLog" },
      { name: "description", content: "Start a training, plan trainings and view statistics." },
      { property: "og:title", content: "Home — RepLog" },
      { property: "og:description", content: "Start a training, plan trainings and view statistics." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Home() {
  const { preferences, loading, t } = usePreferences();
  const { customize: fromMenu } = Route.useSearch();
  const [customize, setCustomize] = useState(false);
  const [timerOpen, setTimerOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const open = useQuery({ queryKey: keys.openTraining, queryFn: getOpenTraining });

  const start = useMutation({
    mutationFn: startTraining,
    onSuccess: (t) => {
      qc.invalidateQueries({ queryKey: keys.openTraining });
      navigate({ to: "/train/$trainingId", params: { trainingId: t.id }, search: { choose: true } });
    },
    onError: (e) => toast.error(e.message),
  });

  const renderWidget = (w: Widget) => (w.id === "timerBar" || w.id === "timer" ? <button onClick={() => setTimerOpen(true)} className={`flex w-full rounded-3xl bg-card text-left active:scale-[0.98] ${w.id === "timerBar" && w.size === "wide" ? "min-h-16 items-center gap-3 px-5 py-3" : "h-36 flex-col justify-between p-5"}`}><Timer className="h-7 w-7 shrink-0 text-primary" /><span className="font-display text-xl font-bold uppercase">{t(widgetNames[w.id])}</span></button> : w.id === "calculator" ? <OneRepMaxCalculator size={w.size} /> : w.id === "calendar" ? <HomeCalendar /> : <button
            onClick={() => w.id === "start" ? start.mutate() : navigate({ to: w.id === "plans" ? "/plans" : w.id === "health" ? "/health" : "/stats" })}
            disabled={w.id === "start" && start.isPending}
            className={`flex w-full flex-col justify-between rounded-3xl p-5 text-left active:scale-[0.98] disabled:opacity-70 ${w.size === "large" ? "h-48" : w.size === "wide" ? "h-32" : "h-36"} ${w.id === "start" ? "bg-primary text-primary-foreground shadow-[var(--shadow-glow)]" : "bg-card"}`}>
            {w.id === "start" ? <Play className="h-9 w-9 fill-current" /> : w.id === "plans" ? <ClipboardList className="h-8 w-8 text-accent" /> : w.id === "health" ? <HeartPulse className="h-8 w-8 text-primary" /> : <BarChart3 className="h-8 w-8 text-chart-3" />}
            <span className={`w-full break-words font-display font-bold uppercase leading-tight ${w.size === "large" ? "text-4xl" : "text-xl"}`}>{t(w.id === "start" && start.isPending ? t("Starting…") : widgetNames[w.id])}</span>
          </button>);
  const editing = customize || fromMenu;
  const closeEditor = () => { setCustomize(false); if (fromMenu) navigate({ to: "/home", search: {}, replace: true }); };

  return (
    <Screen>
      <div className="flex items-center justify-between py-5">
        <span className="font-display text-2xl font-bold uppercase tracking-wider text-primary">RepLog</span>
        <AppMenu onCustomize={() => setCustomize(true)} />
      </div>
      <h1 className="mb-6 text-5xl font-extrabold uppercase leading-none">
        {t("Ready to")} <span className="text-primary">{t("train?")}</span>
      </h1>

      {open.data ? (
        <button
          onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId: open.data!.id } })}
          className="mb-4 flex w-full items-center gap-4 rounded-2xl border border-accent/50 bg-accent/10 p-4 text-left"
        >
          <RotateCcw className="h-8 w-8 shrink-0 text-accent" />
          <div className="min-w-0">
            <div className="font-display text-xl font-bold uppercase">{t("Resume training")}</div>
            <div className="truncate text-sm text-muted-foreground">{t("Started")} {formatDateTime(open.data.started_at)}</div>
          </div>
        </button>
      ) : null}

      {editing ? loading ? <p role="status">{t("Loading…")}</p> : <LayoutEditor onClose={closeEditor} renderWidget={renderWidget} /> : <div className="grid grid-cols-2 gap-4" role="region" aria-label={t("Home widgets")}>
        {preferences.home_layout.filter((w) => w.visible && widgetIds.includes(w.id)).map((w) => <div key={w.id} data-widget={w.id} data-testid={`widget-${w.id}`}
          className={`min-w-0 ${w.size === "small" ? "col-span-1" : "col-span-2"} ${w.size === "large" && w.id === "calculator" ? "min-h-96" : ""}`}>
          {renderWidget(w)}
        </div>)}
      </div>}
      <HomeTimer open={timerOpen} onOpenChange={setTimerOpen} />
    </Screen>
  );
}
