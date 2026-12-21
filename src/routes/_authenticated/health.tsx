import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { supabase } from "@/integrations/supabase/client";
import { emptyHealth, HEALTH_TEXT_MAX, parseHealthForm, type Health } from "@/lib/health";

export const Route = createFileRoute("/_authenticated/health")({
  head: () => ({ meta: [
    { title: "Health data — RepLog" }, { name: "description", content: "Enter your body weight, diagnoses and complaints." },
    { property: "og:title", content: "Health data — RepLog" }, { property: "og:description", content: "Enter your body weight, diagnoses and complaints." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: HealthPage,
});

const field = "w-full min-w-0 rounded-2xl border border-input bg-card px-4 text-lg text-foreground outline-hidden focus:ring-2 focus:ring-ring";

function HealthPage() {
  const { t, userId } = usePreferences();
  const key = ["health", userId];
  const health = useQuery({ queryKey: key, enabled: !!userId, queryFn: async (): Promise<Health> => {
    const { data, error } = await supabase.from("health_profiles").select("weight_kg,diagnoses,complaints").eq("user_id", userId!).maybeSingle();
    if (error) throw new Error(error.message);
    return data ?? emptyHealth;
  } });
  return <Screen>
    <AppHeader title={t("Health data")} back={{ to: "/home" }} />
    {health.isError ? <p role="alert">{t("Something went wrong")} <button className="underline" onClick={() => health.refetch()}>{t("Try again")}</button></p>
      : health.data && userId ? <HealthForm initial={health.data} userId={userId} queryKey={key} /> : <p className="text-muted-foreground">…</p>}
  </Screen>;
}

function HealthForm({ initial, userId, queryKey }: { initial: Health; userId: string; queryKey: unknown[] }) {
  const { t } = usePreferences();
  const qc = useQueryClient();
  const [weight, setWeight] = useState(initial.weight_kg === null ? "" : String(initial.weight_kg));
  const [diagnoses, setDiagnoses] = useState(initial.diagnoses);
  const [complaints, setComplaints] = useState(initial.complaints);
  const save = useMutation({
    mutationFn: async (next: Health) => {
      const { error } = await supabase.from("health_profiles").upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() });
      if (error) throw new Error(error.message);
      return next;
    },
    onSuccess: (next) => { qc.setQueryData(queryKey, next); toast.success(t("Saved")); },
    onError: () => toast.error(t("Could not save your health data. Please try again.")),
  });
  function submit() {
    const next = parseHealthForm({ weight, diagnoses, complaints });
    if (!next) { toast.error(t("Please enter a body weight between 20 and 400 kg and keep each text under 2000 characters.")); return; }
    save.mutate(next);
  }
  return <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex flex-col gap-5">
    <p className="text-sm text-muted-foreground">{t("All fields are optional. Only you can see these entries.")}</p>
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{t("Body weight (kg)")}</span>
      <input className={`${field} h-14`} inputMode="decimal" placeholder="80" value={weight} onChange={(e) => setWeight(e.target.value)} />
    </label>
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{t("Diagnoses from doctors")}</span>
      <textarea className={`${field} min-h-32 py-3`} maxLength={HEALTH_TEXT_MAX} placeholder={t("e.g. herniated disc L4/L5, 2024")} value={diagnoses} onChange={(e) => setDiagnoses(e.target.value)} />
    </label>
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{t("Pain or complaints")}</span>
      <span className="text-sm text-muted-foreground">{t("No diagnosis? Briefly describe what hurts.")}</span>
      <textarea className={`${field} min-h-32 py-3`} maxLength={HEALTH_TEXT_MAX} placeholder={t("e.g. knee pain when squatting")} value={complaints} onChange={(e) => setComplaints(e.target.value)} />
    </label>
    <button disabled={save.isPending} className="h-14 rounded-2xl bg-primary font-bold uppercase text-primary-foreground disabled:opacity-70">{t(save.isPending ? "Saving…" : "Save")}</button>
    <p className="text-sm text-muted-foreground">{t("These entries do not replace medical advice.")}</p>
  </form>;
}
