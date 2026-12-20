import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BarChart3, ClipboardList, LogOut, Play, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { getOpenTraining, keys, startTraining } from "@/lib/db";
import { formatDateTime } from "@/lib/workout";
import { Screen } from "@/components/app/AppHeader";
import { OneRepMaxCalculator } from "@/components/app/OneRepMaxCalculator";

export const Route = createFileRoute("/_authenticated/home")({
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

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <Screen>
      <div className="flex items-center justify-between py-5">
        <span className="font-display text-2xl font-bold uppercase tracking-wider text-primary">RepLog</span>
        <button onClick={signOut} aria-label="Sign out" className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
          <LogOut className="h-5 w-5" />
        </button>
      </div>
      <h1 className="mb-6 text-5xl font-extrabold uppercase leading-none">
        Ready to <span className="text-primary">train?</span>
      </h1>

      {open.data ? (
        <button
          onClick={() => navigate({ to: "/train/$trainingId", params: { trainingId: open.data!.id } })}
          className="mb-4 flex w-full items-center gap-4 rounded-2xl border border-accent/50 bg-accent/10 p-4 text-left"
        >
          <RotateCcw className="h-8 w-8 shrink-0 text-accent" />
          <div className="min-w-0">
            <div className="font-display text-xl font-bold uppercase">Resume training</div>
            <div className="truncate text-sm text-muted-foreground">Started {formatDateTime(open.data.started_at)}</div>
          </div>
        </button>
      ) : null}

      <div className="flex flex-col gap-4">
        <button
          onClick={() => start.mutate()}
          disabled={start.isPending}
          className="flex h-40 flex-col justify-between rounded-3xl bg-primary p-5 text-left text-primary-foreground shadow-[var(--shadow-glow)] active:scale-[0.98] disabled:opacity-70"
        >
          <Play className="h-10 w-10 fill-current" />
          <span className="font-display text-4xl font-extrabold uppercase">
            {start.isPending ? "Starting…" : "Start training"}
          </span>
        </button>
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={() => navigate({ to: "/plans" })}
            className="flex h-36 flex-col justify-between rounded-3xl bg-card p-5 text-left active:scale-[0.98]"
          >
            <ClipboardList className="h-8 w-8 text-accent" />
            <span className="font-display text-2xl font-bold uppercase leading-tight">Plan training</span>
          </button>
          <button
            onClick={() => navigate({ to: "/stats" })}
            className="flex h-36 flex-col justify-between rounded-3xl bg-card p-5 text-left active:scale-[0.98]"
          >
            <BarChart3 className="h-8 w-8 text-chart-3" />
            <span className="font-display text-2xl font-bold uppercase leading-tight">Statistics</span>
          </button>
        </div>
        <OneRepMaxCalculator />
      </div>
    </Screen>
  );
}
