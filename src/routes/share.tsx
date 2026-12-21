import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Dumbbell, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Screen } from "@/components/app/AppHeader";
import { PlanPreview } from "@/components/app/PlanTransfer";
import { supabase } from "@/integrations/supabase/client";
import { importPlan } from "@/lib/plan-import";
import { keys } from "@/lib/db";
import { downloadPlan, parsePlan, serializePlan, type PlanDocument } from "@/lib/plan-transfer";

export const Route = createFileRoute("/share")({
  head: () => ({ meta: [
    { title: "Shared training plan — RepLog" },
    { name: "description", content: "View a shared RepLog training plan and save your own copy." },
    { property: "og:title", content: "Shared training plan — RepLog" },
    { property: "og:description", content: "View a shared RepLog training plan and save your own copy." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: SharedPlan,
});

function SharedPlan() {
  const { t } = usePreferences();
  const [document, setDocument] = useState<PlanDocument | null>(null);
  const [error, setError] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    function read() {
      try { setDocument(parsePlan(window.location.href)); setError(""); }
      catch { setDocument(null); setError(t("This sharing link is invalid or incomplete.")); }
      setLoaded(true);
    }
    read(); window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  async function save() {
    if (!document || busy) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        sessionStorage.setItem("replog-pending-plan", serializePlan(document));
        await navigate({ to: "/auth" });
        return;
      }
      const planId = await importPlan(document);
      await Promise.all([qc.invalidateQueries({ queryKey: keys.plans }), qc.invalidateQueries({ queryKey: keys.exercises })]);
      toast.success(t("Plan saved to your plans"));
      await navigate({ to: "/plans/$planId", params: { planId } });
    } catch (error) { toast.error(error instanceof Error ? error.message : t("Could not save this plan.")); }
    finally { setBusy(false); }
  }

  return <Screen>
    <header className="mb-6 flex items-center gap-2 border-b border-border py-5 text-primary"><Dumbbell /><span className="font-display text-2xl font-bold">RepLog</span></header>
    <p className="mb-2 text-sm uppercase text-muted-foreground">{t("Shared training plan")}</p>
    {document ? <>
      <PlanPreview document={document} />
      <p className="my-4 text-sm text-muted-foreground">{t("Saving creates your own independent copy.")}</p>
      <Button className="mb-3 h-12 w-full" onClick={save} disabled={busy}><Plus />{busy ? t("Saving…") : t("Save to my plans")}</Button>
      <Button variant="secondary" className="h-12 w-full" onClick={() => downloadPlan(document)}><Download /> {t("Download JSON")}</Button>
    </> : <p role="status" className="mb-4 text-muted-foreground">{loaded ? error : t("Loading plan…")}</p>}
    <Button asChild variant="link" className="mt-4"><Link to="/plans">{t("My plans")}</Link></Button>
  </Screen>;
}