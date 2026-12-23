import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getPlan, getTraining, keys, listTrainingSets } from "@/lib/db";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { CircuitTraining } from "@/components/app/CircuitTraining";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { useCycleWeek } from "@/components/app/CycleBanner";

export const Route = createFileRoute("/_authenticated/train/$trainingId/circuit/$circuitId")({
  head: () => ({ meta: [
    { title: "Circuit training — RepLog" }, { name: "description", content: "Run your circuit with an interval clock and log each station and round." },
    { property: "og:title", content: "Circuit training — RepLog" }, { property: "og:description", content: "Run your circuit with an interval clock and log each station and round." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: CircuitPage,
});

function CircuitPage() {
  const { t } = usePreferences();
  const { trainingId, circuitId } = Route.useParams();
  const training = useQuery({ queryKey: keys.training(trainingId), queryFn: () => getTraining(trainingId) });
  const planId = training.data?.plan_id;
  const plan = useQuery({ queryKey: keys.plan(planId ?? ""), queryFn: () => getPlan(planId ?? ""), enabled: !!planId });
  const sets = useQuery({ queryKey: keys.trainingSets(trainingId), queryFn: () => listTrainingSets(trainingId) });
  const cycle = useCycleWeek();
  const circuit = plan.data?.circuits.find((c) => c.id === circuitId);
  const items = plan.data?.items.filter((item) => item.circuit_id === circuitId) ?? [];
  const loading = training.isLoading || (planId && plan.isLoading) || sets.isLoading || cycle.loading;
  if (loading || training.error || plan.error || sets.error || !circuit || !items.length) return <Screen><AppHeader title={t("Circuit training")} back={{ to: "/train/$trainingId", params: { trainingId } }} /><p>{t(loading ? "Loading…" : "Circuit not found. Add stations to the plan first.")}</p></Screen>;
  return <CircuitTraining key={`${trainingId}:${circuitId}`} trainingId={trainingId} circuit={circuit} items={items} saved={sets.data ?? []} deload={!!cycle.deloadFrom} finished={!!training.data?.finished_at} />;
}
