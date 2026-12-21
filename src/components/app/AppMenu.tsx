import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Languages, LayoutGrid, Link2, LogOut, Menu, Palette, Settings, FileText, Mail, CircleHelp } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { accents } from "@/lib/preferences";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "./PreferencesProvider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";

export function LanguagePicker({ hideLegend = false }: { hideLegend?: boolean }) {
  const { preferences, update, saving, loading, t } = usePreferences();
  return <fieldset disabled={saving || loading} className="grid grid-cols-2 gap-2">
    <legend className={hideLegend ? "sr-only" : "mb-2 text-sm font-semibold"}>{t("Language")}</legend>
    {(["en", "de"] as const).map((language) => <Button key={language} type="button" aria-pressed={preferences.language === language}
      variant={preferences.language === language ? "default" : "secondary"} onClick={() => update({ language })}>{language === "en" ? "English" : "Deutsch"}</Button>)}
  </fieldset>;
}
export function ColorPicker({ hideLegend = false }: { hideLegend?: boolean }) {
  const { preferences, update, saving, loading, t } = usePreferences();
  return <fieldset disabled={saving || loading} className="grid grid-cols-2 gap-2">
    <legend className={hideLegend ? "sr-only" : "mb-2 text-sm font-semibold"}>{t("Accent color")}</legend>
    {accents.map((accent) => <Button key={accent} type="button" aria-pressed={preferences.accent === accent}
      variant="secondary" className={preferences.accent === accent ? "ring-2 ring-primary" : ""} onClick={() => update({ accent })}>
      <span aria-hidden className={`accent-swatch-${accent} h-4 w-4 rounded-full`} />{t(accent.charAt(0).toUpperCase() + accent.slice(1))}</Button>)}
  </fieldset>;
}
export function AppMenu({ onCustomize }: { onCustomize?: () => void }) {
  const [open, setOpen] = useState(false);
  const { t } = usePreferences();
  const navigate = useNavigate(), qc = useQueryClient();
  async function signOut() {
    await qc.cancelQueries();
    const { error } = await supabase.auth.signOut();
    if (error) return;
    qc.clear(); setOpen(false); await navigate({ to: "/auth", replace: true });
  }
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><button aria-label={t("Menu")} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-foreground"><Menu className="h-5 w-5" /></button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-3xl">
      <DialogTitle className="font-display text-3xl uppercase">{t("Menu")}</DialogTitle>
      <DialogDescription className="sr-only">{t("Settings")}</DialogDescription>
      <Accordion type="multiple" className="rounded-2xl bg-secondary/50 px-4">
        <AccordionItem value="language">
          <AccordionTrigger className="h-12 py-0 text-base font-semibold"><span className="flex items-center gap-2"><Languages className="h-5 w-5" />{t("Language")}</span></AccordionTrigger>
          <AccordionContent className="px-1 pt-1"><LanguagePicker hideLegend /></AccordionContent>
        </AccordionItem>
        <AccordionItem value="appearance" className="border-b-0">
          <AccordionTrigger className="h-12 py-0 text-base font-semibold"><span className="flex items-center gap-2"><Palette className="h-5 w-5" />{t("Appearance")}</span></AccordionTrigger>
          <AccordionContent className="px-1 pt-1"><p className="mb-2 text-sm text-muted-foreground">{t("Accent color")}</p><ColorPicker hideLegend /></AccordionContent>
        </AccordionItem>
      </Accordion>
      {onCustomize ? <Button variant="secondary" className="h-12 justify-start" onClick={() => { setOpen(false); onCustomize(); }}><LayoutGrid />{t("Customize home")}</Button> : <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/home" search={{ customize: true }} onClick={() => setOpen(false)}><LayoutGrid />{t("Customize home")}</Link></Button>}
      <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/connect" onClick={() => setOpen(false)}><Link2 />{t("Connect apps")}</Link></Button>
      <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/settings" onClick={() => setOpen(false)}><Settings />{t("Settings")}</Link></Button>
      <div className="grid gap-2 border-t border-border pt-3">
        <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/imprint" onClick={() => setOpen(false)}><FileText />{t("Imprint")}</Link></Button>
        <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/contact" onClick={() => setOpen(false)}><Mail />{t("Contact")}</Link></Button>
        <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/help" onClick={() => setOpen(false)}><CircleHelp />{t("Navigation help (FAQ)")}</Link></Button>
      </div>
      <Button variant="ghost" className="h-12 justify-start border-t border-border text-destructive" onClick={signOut}><LogOut />{t("Sign out")}</Button>
    </DialogContent>
  </Dialog>;
}
