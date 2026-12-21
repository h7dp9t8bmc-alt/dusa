import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { supabase } from "@/integrations/supabase/client";
import { nextPlanColor } from "@/lib/calendar";
import { goalInfo, goals } from "@/lib/cycles";
import { keys, listPlans } from "@/lib/db";
import { exerciseLabel } from "@/lib/exercise-catalog";
import { importPlan } from "@/lib/plan-import";
import { templatePlans, templateSplits, templateTypes, toTemplateGoal, toTemplateSplit, toTemplateType } from "@/lib/plan-templates";

export const Route = createFileRoute("/_authenticated/templates")({
  validateSearch: z.object({ goal: z.string().optional(), type: z.string().optional(), split: z.coerce.string().optional() }),
  head: () => ({ meta: [{ title: "Ready-made plans — RepLog" }, { name: "description", content: "Choose a ready-made training plan as a template." }, { property: "og:title", content: "Ready-made plans — RepLog" }, { property: "og:description", content: "Choose a ready-made training plan as a template." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Templates,
});

function Chips<T extends string | number>({ label, options, value, onPick }: { label: string; options: readonly { id: T; label: string }[]; value: T; onPick: (id: T) => void }) {
  return <div role="group" aria-label={label} className="mb-5">
    <p className="mb-2 text-sm font-semibold">{label}</p>
    <div className="flex flex-wrap gap-2">
      {options.map((option) => <button key={option.id} type="button" aria-pressed={value === option.id} onClick={() => onPick(option.id)}
        className={`min-h-11 rounded-full px-4 text-sm font-semibold ${value === option.id ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{option.label}</button>)}
    </div>
  </div>;
}

function Templates() {
  const { t, preferences } = usePreferences();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useNavigate();
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const goal = toTemplateGoal(search.goal);
  const type = toTemplateType(search.type);
  const split = toTemplateSplit(search.split);
  const plans = templatePlans(goal, type, split, t);
  const pick = (patch: { goal?: string; type?: string; split?: string }) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false });

  async function take() {
    if (busy) return;
    setBusy(true);
    const created: string[] = [];
    try {
      const colors = (await qc.fetchQuery({ queryKey: keys.plans, queryFn: listPlans })).map((plan) => plan.color);
      for (const plan of plans) {
        const id = await importPlan(plan.document);
        created.push(id);
        const color = nextPlanColor(colors);
        colors.push(color);
        await supabase.from("plans").update({ color }).eq("id", id);
      }
      toast.success(created.length === 1 ? t("Plan created from template") : `${created.length} ${t("plans created from template")}`);
    } catch (error) {
      toast.error(`${error instanceof Error ? t(error.message) : t("Import failed")} ${created.length ? `${created.length} / ${plans.length} ${t("plans created from template")}.` : ""}`.trim());
    } finally {
      await Promise.all([qc.invalidateQueries({ queryKey: keys.plans }), qc.invalidateQueries({ queryKey: keys.exercises })]);
      setBusy(false);
    }
    const first = created[0];
    if (created.length === 1 && first && plans.length === 1) await go({ to: "/plans/$planId", params: { planId: first } });
    else if (created.length) await go({ to: "/plans" });
  }

  return (
    <Screen>
      <AppHeader title={t("Ready-made plans")} back={{ to: "/plans" }} />
      <p className="mb-5 text-sm text-muted-foreground">{t("Choose goal, exercise type and split. The template becomes your own plan that you can change freely afterwards.")}</p>
      <Chips label={t("Goal")} value={goal} onPick={(id) => pick({ goal: id })}
        options={goals.map((id) => ({ id, label: `${t(goalInfo[id].label)} (${goalInfo[id].minReps}–${goalInfo[id].maxReps})` }))} />
      <Chips label={t("Exercise type")} value={type} onPick={(id) => pick({ type: id })} options={templateTypes.map((entry) => ({ id: entry.id, label: t(entry.label) }))} />
      <Chips label={t("Split")} value={split} onPick={(id) => pick({ split: String(id) })} options={templateSplits.map((entry) => ({ id: entry.id, label: t(entry.label) }))} />
      <h2 className="mb-3 font-display text-xl font-bold uppercase">{t("Preview")}</h2>
      <div className="flex flex-col gap-3">
        {plans.map((plan) => <section key={plan.label} aria-label={plan.document.name} className="min-w-0 rounded-2xl bg-card p-4">
          <h3 className="break-words text-lg font-bold">{plan.document.name}</h3>
          <ol className="mt-2 divide-y divide-border">
            {plan.document.exercises.map((exercise, index) => <li key={exercise.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-2">
              <span className="min-w-0 break-words">{index + 1}. {exerciseLabel(exercise.name, preferences.language)}</span>
              <span className="shrink-0 text-sm text-muted-foreground">{exercise.sets} × {exercise.reps}</span>
            </li>)}
          </ol>
        </section>)}
      </div>
      <p className="mt-4 text-sm text-muted-foreground">{t("Weights start at 0 kg – enter your own. Sets and repetitions are starting values within the range of the goal.")}</p>
      <button type="button" disabled={busy} onClick={() => void take()} className="mt-4 h-14 w-full rounded-2xl bg-primary px-5 text-lg font-bold uppercase text-primary-foreground disabled:opacity-60">
        {busy ? t("Creating…") : split === 1 ? t("Use template") : `${t("Use template")} (${plans.length} ${t("Plans")})`}
      </button>
    </Screen>
  );
}
