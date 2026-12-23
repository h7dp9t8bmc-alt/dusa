import { usePreferences } from "@/components/app/PreferencesProvider";
import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Copy, Download, Link2, Share2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { importPlan } from "@/lib/plan-import";
import { keys, type Plan, type PlanExercise, type PlanCircuit } from "@/lib/db";
import { downloadPlan, MAX_IMPORT_BYTES, parsePlan, planDocument, serializePlan, sharePlanUrl, type PlanDocument } from "@/lib/plan-transfer";

export function PlanPreview({ document }: { document: PlanDocument }) {
  const { t } = usePreferences();
  return <section className="min-w-0">
    <h2 className="break-words text-2xl font-bold">{document.name}</h2>
    <p className="mb-3 text-sm text-muted-foreground">{document.exercises.length} {t("exercises")}</p>
    {document.circuits?.map((c, i) => <p key={i} className="mb-2 text-sm text-primary">{t("Circuit")} {i + 1} · {c.rounds} {t("Rounds")} · {t("Round rest (seconds)")}: {c.round_rest_seconds}</p>)}
    <ol className="divide-y divide-border">
      {document.exercises.map((exercise, index) => <li key={index} className="flex min-w-0 items-center justify-between gap-3 py-3">
        <span className="min-w-0 break-words font-semibold">{index + 1}. {exercise.name}{exercise.circuit !== undefined ? <span className="block text-xs text-primary">{t("Circuit")} {exercise.circuit + 1} · {exercise.work_seconds} s / {exercise.rest_seconds} s</span> : null}</span>
        <span className="shrink-0 text-right text-sm text-muted-foreground">{exercise.duration_minutes ? `${exercise.duration_minutes} min` : <>{exercise.sets} × {exercise.reps}<br />{exercise.weight} kg</>}</span>
      </li>)}
    </ol>
  </section>;
}

export function PlanExport({ plan, items, circuits = [] }: { plan: Plan; items: PlanExercise[]; circuits?: PlanCircuit[] }) {
  const { t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [json, setJson] = useState("");
  const [link, setLink] = useState("");
  const [linkError, setLinkError] = useState("");

  function prepare(value: boolean) {
    if (!value) { setOpen(false); return; }
    try {
      const document = planDocument(plan, items, circuits);
      setJson(serializePlan(document));
      // Not published yet: links use the current address. Point editor previews at the published address once there is one.
      const origin = window.location.origin;
      try { setLink(sharePlanUrl(document, origin)); setLinkError(""); }
      catch (error) { setLink(""); setLinkError(error instanceof Error ? t(error.message) : t("Use the JSON export for this plan.")); }
      setOpen(true);
    } catch { toast.error(t("Check the plan’s exercise targets before exporting.")); }
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast.success(t("Copied")); }
    catch { toast.error(t("Clipboard unavailable. Select the text and copy it manually.")); }
  }
  return <Dialog open={open} onOpenChange={prepare}>
    <DialogTrigger asChild><Button variant="secondary" className="h-12 flex-1"><Share2 /> {t("Share / export")}</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg p-4 sm:p-6">
      <DialogHeader><DialogTitle>{t("Share / export plan")}</DialogTitle><DialogDescription>{t("Snapshot of")} {plan.name}. {t("Anyone with the link can view this plan; your workouts stay private.")}</DialogDescription></DialogHeader>
      {link ? <label className="grid min-w-0 gap-2 text-sm font-semibold">{t("Sharing link")}
        <input aria-label={t("Sharing link")} readOnly value={link} onFocus={(e) => e.target.select()} className="h-11 w-full min-w-0 rounded-md border border-input bg-muted px-3 font-normal" />
        <Button variant="secondary" className="h-11" onClick={() => copy(link)}><Link2 /> {t("Copy link")}</Button>
      </label> : <p role="status" className="text-sm text-muted-foreground">{linkError}</p>}
      <label className="grid gap-2 text-sm font-semibold">JSON
        <textarea aria-label="Exported JSON" readOnly value={json} onFocus={(e) => e.target.select()} className="h-44 w-full resize-y rounded-md border border-input bg-muted p-3 font-mono text-xs font-normal" />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" className="h-12" onClick={() => copy(json)}><Copy /> {t("Copy JSON")}</Button>
        <Button className="h-12" onClick={() => downloadPlan(parsePlan(json))}><Download /> {t("Download JSON")}</Button>
      </div>
    </DialogContent>
  </Dialog>;
}

export function PlanImport() {
  const { t } = usePreferences();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState<PlanDocument | null>(null);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const qc = useQueryClient();

  function change(text: string) {
    setText(text); setError(""); setPreview(null);
    if (!text.trim()) return;
    try { setPreview(parsePlan(text)); }
    catch (error) { setError(error instanceof Error ? t(error.message) : t("Invalid plan")); }
  }
  async function save() {
    if (!preview || busy) return;
    setBusy(true); setError("");
    try {
      const planId = await importPlan(preview);
      await Promise.all([qc.invalidateQueries({ queryKey: keys.plans }), qc.invalidateQueries({ queryKey: keys.exercises })]);
      setOpen(false); change(""); toast.success(t("Plan imported"));
      await navigate({ to: "/plans/$planId", params: { planId } });
    } catch (error) { setError(error instanceof Error ? t(error.message) : t("Import failed")); }
    finally { setBusy(false); }
  }
  return <Dialog open={open} onOpenChange={(value) => { if (!busy) setOpen(value); }}>
    <DialogTrigger asChild><Button variant="secondary" className="mb-4 h-12 w-full"><Upload /> {t("Import plan")}</Button></DialogTrigger>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg p-4 sm:p-6">
      <DialogHeader><DialogTitle>{t("Import plan")}</DialogTitle><DialogDescription>{t("Import as a new plan. Existing plans and workouts are unchanged.")}</DialogDescription></DialogHeader>
      <input ref={fileInput} type="file" accept=".json,application/json" aria-label={t("JSON plan file")} className="hidden" disabled={busy} onChange={async (event) => {
        const file = event.target.files?.[0]; event.target.value = "";
        if (!file) return;
        if (file.size > MAX_IMPORT_BYTES) { setPreview(null); setError("Plan must be smaller than 100 KB."); return; }
        try { change(await file.text()); } catch { setError(t("Could not read this file.")); setPreview(null); }
      }} />
      <Button variant="outline" className="h-11" disabled={busy} onClick={() => fileInput.current?.click()}><Upload /> {t("Choose JSON file")}</Button>
      <label className="grid gap-2 text-sm font-semibold">{t("JSON or sharing link")}
        <textarea aria-label={t("JSON or sharing link")} value={text} disabled={busy} onChange={(event) => change(event.target.value)} className="h-40 w-full resize-y rounded-md border border-input bg-muted p-3 font-mono text-xs font-normal" />
      </label>
      {error ? <p role="alert" className="break-words text-sm text-destructive">{error}</p> : null}
      {preview ? <PlanPreview document={preview} /> : null}
      <Button className="h-12" disabled={!preview || busy} onClick={save}>{busy ? t("Importing…") : t("Import as new plan")}</Button>
    </DialogContent>
  </Dialog>;
}