import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Languages, LayoutGrid, LogOut, Menu, Palette, Settings } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "./PreferencesProvider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";

export function LanguagePicker() {
  const { preferences, update, saving, loading, t } = usePreferences();
  return <fieldset disabled={saving || loading} className="grid grid-cols-2 gap-2">
    <legend className="mb-2 text-sm font-semibold">{t("Language")}</legend>
    {(["en", "de"] as const).map((language) => <Button key={language} type="button" aria-pressed={preferences.language === language}
      variant={preferences.language === language ? "default" : "secondary"} onClick={() => update({ language })}>{language === "en" ? "English" : "Deutsch"}</Button>)}
  </fieldset>;
}
export function ColorPicker() {
  const { preferences, update, saving, loading, t } = usePreferences();
  return <fieldset disabled={saving || loading} className="grid grid-cols-2 gap-2">
    <legend className="mb-2 text-sm font-semibold">{t("Accent color")}</legend>
    {(["lime", "blue", "violet", "orange"] as const).map((accent) => <Button key={accent} type="button" aria-pressed={preferences.accent === accent}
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
      <div className="flex items-center gap-2 text-muted-foreground"><Languages className="h-5 w-5" /><span>{t("Language")}</span></div>
      <LanguagePicker />
      <div className="flex items-center gap-2 border-t border-border pt-4 text-muted-foreground"><Palette className="h-5 w-5" /><span>{t("Appearance")}</span></div>
      <ColorPicker />
      {onCustomize ? <Button variant="secondary" className="h-12 justify-start" onClick={() => { setOpen(false); onCustomize(); }}><LayoutGrid />{t("Customize home")}</Button> : <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/home" search={{ customize: true }} onClick={() => setOpen(false)}><LayoutGrid />{t("Customize home")}</Link></Button>}
      <Button asChild variant="secondary" className="h-12 justify-start"><Link to="/settings" onClick={() => setOpen(false)}><Settings />{t("Settings")}</Link></Button>
      <Button variant="ghost" className="h-12 justify-start border-t border-border text-destructive" onClick={signOut}><LogOut />{t("Sign out")}</Button>
    </DialogContent>
  </Dialog>;
}
