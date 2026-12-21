import { createFileRoute, Link } from "@tanstack/react-router";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { usePreferences } from "@/components/app/PreferencesProvider";

export const Route = createFileRoute("/imprint")({
  head: () => ({ meta: [
    { title: "Imprint — RepLog" }, { name: "description", content: "Operator information for RepLog. Provisional draft." },
    { property: "og:title", content: "Imprint — RepLog" }, { property: "og:description", content: "Operator information for RepLog. Provisional draft." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }), component: ImprintPage,
});

function ImprintPage() {
  const { t } = usePreferences();
  return <Screen>
    <AppHeader title={t("Imprint")} back={{ to: "/home" }} />
    <p className="mb-4 rounded-2xl border border-border bg-secondary p-4 text-sm font-semibold">{t("Provisional imprint — operator details are missing. Complete and obtain legal review before publication.")}</p>
    <section className="mb-4 rounded-3xl bg-card p-5">
      <h2 className="mb-4 text-xl font-bold">{t("Operator details")}</h2>
      <dl className="space-y-4 text-sm">
        {[["Full name / company", "[Operator name / company]"], ["Postal address", "[Street, number, postal code, city, country]"], ["Contact email", "contact@example.com"]].map(([label, value]) => <div key={label}>
          <dt className="font-semibold">{t(label ?? "")}</dt><dd className="mt-1 break-words text-muted-foreground">{t(value ?? "")} <span className="block text-xs">{t("Placeholder — not real contact details")}</span></dd>
        </div>)}
      </dl>
      <p className="mt-5 text-sm leading-relaxed text-muted-foreground">{t("Further required details depend on the operator and must be checked before publication.")}</p>
    </section>
    <Link to="/contact" className="flex min-h-12 items-center justify-center rounded-2xl bg-secondary px-4 font-semibold">{t("Contact")}</Link>
  </Screen>;
}