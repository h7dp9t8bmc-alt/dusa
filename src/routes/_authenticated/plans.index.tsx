import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { createPlan, keys, listPlans } from "@/lib/db";
import { nextPlanColor, planColorValue, toPlanColor } from "@/lib/calendar";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { PlanImport } from "@/components/app/PlanTransfer";

export const Route = createFileRoute("/_authenticated/plans/")({
  head: () => ({ meta: [{ title: "Plans — RepLog" }, { name: "description", content: "Manage training plans." }, { property: "og:title", content: "Plans — RepLog" }, { property: "og:description", content: "Manage training plans." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Plans,
});

function Plans() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const plans = useQuery({ queryKey: keys.plans, queryFn: listPlans });
  const add = useMutation({ mutationFn: (planName: string) => createPlan(planName, nextPlanColor((plans.data ?? []).map((p) => p.color))), onSuccess: (p) => navigate({ to: "/plans/$planId", params: { planId: p.id } }), onError: (e) => toast.error(e.message) });
  return (
    <Screen>
      <AppHeader title={t("Plans")} back={{ to: "/home" }} />
      <Link to="/exercises" className="mb-3 flex h-14 items-center justify-center rounded-2xl bg-secondary text-lg font-bold uppercase">{t("Manage exercises")}</Link>
      <Link to="/cycles" className="mb-3 flex h-14 items-center justify-center rounded-2xl bg-secondary text-lg font-bold uppercase">{t("Training cycles")}</Link>
      <Link to="/templates" className="mb-4 flex h-14 items-center justify-center rounded-2xl bg-secondary text-lg font-bold uppercase">{t("Ready-made plans")}</Link>
      <PlanImport />
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) add.mutate(name.trim()); }} className="mb-6 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("New plan name")} aria-label={t("New plan name")} className="h-14 min-w-0 flex-1 rounded-2xl border border-input bg-card px-4 text-lg outline-hidden" />
        <button className="h-14 rounded-2xl bg-primary px-5 font-bold uppercase text-primary-foreground">{t("Create")}</button>
      </form>
      <ul className="flex flex-col gap-3">
        {plans.data?.map((p) => (
          <li key={p.id}><Link to="/plans/$planId" params={{ planId: p.id }} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-card p-4 font-display text-2xl font-bold uppercase"><span aria-hidden className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: planColorValue[toPlanColor(p.color)] }} /><span className="truncate">{p.name}</span></Link></li>
        ))}
      </ul>
      {plans.data?.length === 0 ? <p className="text-muted-foreground">{t("No plans yet.")}</p> : null}
    </Screen>
  );
}
