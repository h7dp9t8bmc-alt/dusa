import { LanguagePicker } from "@/components/app/AppMenu";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Dumbbell } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "RepLog — Workout tracker" },
      { name: "description", content: "Track workouts, plan trainings and see your progress on your phone." },
      { property: "og:title", content: "RepLog — Workout tracker" },
      { property: "og:description", content: "Track workouts, plan trainings and see your progress on your phone." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/home", replace: true });
    });
  }, [navigate]);

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-6 py-10">
      <div className="flex items-center gap-2 text-primary">
        <Dumbbell className="h-7 w-7" />
        <span className="font-display text-2xl font-bold uppercase tracking-wider">RepLog</span>
      </div>
      <div>
        <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.9]">
          {t("Lift.")}
          <br />
          {t("Log.")}
          <br />
          <span className="text-primary">{t("Progress.")}</span>
        </h1>
        <p className="mt-5 text-lg text-muted-foreground">
          {t("Your workouts, plans and stats in your pocket. Built for one-handed use between sets.")}
        </p>
      </div>
      <Link
        to="/auth"
        className="flex h-14 items-center justify-center rounded-2xl bg-primary text-lg font-bold uppercase tracking-wide text-primary-foreground shadow-[var(--shadow-glow)]"
      >
        {t("Get started")}
      </Link>
      <LanguagePicker />
    </main>
  );
}
