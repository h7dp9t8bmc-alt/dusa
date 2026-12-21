import { createFileRoute, Link } from "@tanstack/react-router";
import { Mail, CircleHelp } from "lucide-react";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Contact — RepLog" }, { name: "description", content: "Contact information and help for RepLog." },
    { property: "og:title", content: "Contact — RepLog" }, { property: "og:description", content: "Contact information and help for RepLog." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: ContactPage,
});

function ContactPage() {
  const { t } = usePreferences();
  return <Screen>
    <AppHeader title={t("Contact")} back={{ to: "/home" }} />
    <section className="mb-4 rounded-3xl bg-card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-xl font-bold"><Mail className="h-5 w-5 shrink-0 text-primary" />{t("Contact email")}</h2>
      <p className="mb-2 break-all font-semibold">contact@example.com</p>
      <p className="text-sm leading-relaxed text-muted-foreground">{t("Placeholder — not monitored. No message can be sent through this page yet.")}</p>
    </section>
    <section className="rounded-3xl bg-card p-5">
      <h2 className="mb-2 text-xl font-bold">{t("Questions about the app?")}</h2>
      <p className="mb-4 text-sm text-muted-foreground">{t("Find quick explanations of plans, training, cardio and statistics in the navigation help.")}</p>
      <Link to="/help" className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-primary px-4 text-center font-semibold text-primary-foreground"><CircleHelp className="h-5 w-5 shrink-0" />{t("Navigation help (FAQ)")}</Link>
    </section>
  </Screen>;
}