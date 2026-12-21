import { createFileRoute } from "@tanstack/react-router";
import { Activity, Apple, HeartPulse, Smartphone, Watch } from "lucide-react";
import type { ReactNode } from "react";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";

export const Route = createFileRoute("/_authenticated/connect")({
  head: () => ({ meta: [
    { title: "Connect apps — RepLog" }, { name: "description", content: "Connect health apps, nutrition trackers and fitness trackers." },
    { property: "og:title", content: "Connect apps — RepLog" }, { property: "og:description", content: "Connect health apps, nutrition trackers and fitness trackers." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: ConnectPage,
});

// Connections need the phone app; until it exists every entry is shown as not available.
const groups: { title: string; items: { icon: ReactNode; name: string; text: string }[] }[] = [
  { title: "Health apps", items: [
    { icon: <Apple className="h-7 w-7" />, name: "Apple Health (iPhone)", text: "Body weight, steps and workouts from your iPhone." },
    { icon: <HeartPulse className="h-7 w-7" />, name: "Health Connect (Android)", text: "Body weight, steps and workouts from your Android phone." },
  ] },
  { title: "Nutrition trackers", items: [
    { icon: <Activity className="h-7 w-7" />, name: "Nutrition tracker", text: "Calories and nutrients from your nutrition app." },
  ] },
  { title: "Fitness trackers", items: [
    { icon: <Watch className="h-7 w-7" />, name: "Fitness tracker or smartwatch", text: "Heart rate, sleep and activity from your tracker." },
  ] },
];

function ConnectPage() {
  const { t } = usePreferences();
  return <Screen>
    <AppHeader title={t("Connect apps")} back={{ to: "/home" }} />
    <p className="mb-5 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-accent/50 bg-accent/10 p-4 text-sm">
      <Smartphone className="h-6 w-6 shrink-0 text-accent" />
      <span>{t("Connecting other apps needs the RepLog phone app, which does not exist yet. Until then nothing is connected and no data is exchanged.")}</span>
    </p>
    {groups.map((group) => <section key={group.title} className="mb-6">
      <h2 className="mb-2 text-lg font-bold uppercase text-muted-foreground">{t(group.title)}</h2>
      <ul className="flex flex-col gap-3">
        {group.items.map((item) => <li key={item.name} className="rounded-2xl bg-card p-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
            <span className="text-primary">{item.icon}</span>
            <div className="min-w-0">
              <p className="break-words font-display text-xl font-bold uppercase leading-tight">{t(item.name)}</p>
              <p className="text-sm text-muted-foreground">{t(item.text)}</p>
            </div>
          </div>
          <button type="button" disabled className="mt-3 h-12 w-full rounded-2xl bg-secondary text-sm font-bold uppercase text-muted-foreground">{t("Not available yet")}</button>
        </li>)}
      </ul>
    </section>)}
  </Screen>;
}
