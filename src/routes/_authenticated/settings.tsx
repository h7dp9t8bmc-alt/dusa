import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ShieldCheck, UserRound, FileText } from "lucide-react";
import { AppHeader, Screen } from "@/components/app/AppHeader";
import { ColorPicker, LanguagePicker } from "@/components/app/AppMenu";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { supabase } from "@/integrations/supabase/client";
import { legalDrafts } from "@/lib/legal-drafts";
export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [
    { title: "Settings — RepLog" }, { name: "description", content: "Account details, language, colors and legal information." },
    { property: "og:title", content: "Settings — RepLog" }, { property: "og:description", content: "Manage your RepLog settings." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: SettingsPage,
});
function SettingsPage() {
  const { preferences, t, userId } = usePreferences();
  const account = useQuery({ queryKey: ["account", userId], enabled: !!userId, queryFn: async () => {
    const { data, error } = await supabase.auth.getUser(); if (error) throw error;
    return { email: data.user?.email, id: data.user?.id };
  } });
  const legal = legalDrafts[preferences.language];
  return <Screen>
    <AppHeader title={t("Settings")} back={{ to: "/home" }} />
    <section className="mb-4 rounded-3xl bg-card p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold uppercase"><UserRound className="text-primary" />{t("Account data")}</h2>
      {account.isError ? <p role="alert">{t("Something went wrong")}</p> : <dl className="space-y-3 text-sm">
        <div><dt className="text-muted-foreground">{t("Email")}</dt><dd className="break-all">{account.data?.email ?? "…"}</dd></div>
        <div><dt className="text-muted-foreground">{t("Account ID")}</dt><dd className="break-all font-mono text-xs">{account.data?.id ?? "…"}</dd></div>
      </dl>}
    </section>
    <section className="mb-4 space-y-5 rounded-3xl bg-card p-5"><LanguagePicker /><ColorPicker /></section>
    <Accordion type="multiple" className="rounded-3xl bg-card px-5">
      <AccordionItem value="privacy"><AccordionTrigger className="font-display text-2xl font-bold uppercase"><span className="flex items-center gap-2"><ShieldCheck className="text-primary" />{t("Privacy")}</span></AccordionTrigger>
        <AccordionContent className="space-y-4"><p className="rounded-xl bg-secondary p-3 text-sm font-semibold">{legal.warning}</p>
          {legal.privacy.map(([heading, text]) => <section key={heading}><h3 className="mb-1 text-lg font-bold">{heading}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></section>)}
          <a className="inline-block text-sm underline" href="https://commission.europa.eu/privacy-policy-websites-managed-european-commission_en" target="_blank" rel="noreferrer">{preferences.language === "de" ? "EU-Informationen zum Datenschutz" : "EU information on data protection"}</a>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="terms"><AccordionTrigger className="font-display text-2xl font-bold uppercase"><span className="flex items-center gap-2"><FileText className="text-primary" />{t("Terms of use")}</span></AccordionTrigger>
        <AccordionContent className="space-y-4"><p className="rounded-xl bg-secondary p-3 text-sm font-semibold">{legal.warning}</p>
          {legal.terms.map(([heading, text]) => <section key={heading}><h3 className="mb-1 text-lg font-bold">{heading}</h3><p className="text-sm leading-relaxed text-muted-foreground">{text}</p></section>)}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </Screen>;
}
