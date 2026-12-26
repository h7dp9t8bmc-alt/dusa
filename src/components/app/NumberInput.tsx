import { useMemo, useState } from "react";
import { Minus, Plus, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NumberWheel } from "./NumberWheel";
import { usePreferences } from "./PreferencesProvider";
import { wheelValues } from "@/lib/wheel-values";

// Text entry remains available; only an explicitly confirmed wheel value is committed.
export function NumberInput({ label, value, min = 0, max = 500, step = 1, disabled = false, onChange, onCommit }: {
  label: string; value: string | number; min?: number; max?: number; step?: number; disabled?: boolean;
  onChange?: (value: string) => void;
  onCommit?: (value: string) => void;
}) {
  const { t } = usePreferences();
  const [text, setText] = useState(String(value));
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(min);
  const [wheelValue, setWheelValue] = useState(min);
  const [manual, setManual] = useState(false);
  const [manualText, setManualText] = useState("");
  const [previous, setPrevious] = useState(value);
  if (previous !== value) { setPrevious(value); setText(String(value)); }
  const numeric = Number(text.replace(",", "."));
  const current = Number.isFinite(numeric) ? Math.max(min, Math.min(max, numeric)) : min;
  const values = useMemo(() => wheelValues(current, step, max).filter((v) => v >= min && v <= max), [current, min, max, step]);
  function change(next: string, commit = false) {
    setText(next); onChange?.(next);
    if (commit) onCommit?.(next);
  }
  function shift(direction: number) {
    const next = Math.max(min, Math.min(max, Math.round(((open ? draft : current) + direction * step) * 100) / 100));
    if (open) { setDraft(next); setWheelValue(next); setManualText(String(next)); }
    else change(String(next), true);
  }
  function activate() {
    if (disabled || open) return;
    setDraft(current); setWheelValue(current); setManualText(text); setManual(false); setOpen(true);
  }
  const selected = open ? draft : current;
  return <div className="mt-1 min-w-0" data-vaul-no-drag>
    <div className="grid grid-cols-[32px_minmax(0,1fr)_32px] items-center rounded-lg bg-muted">
      <button type="button" aria-label={`${t("Decrease")}: ${label}`} disabled={disabled || selected <= min} onClick={() => shift(-1)} className="flex h-11 items-center justify-center text-primary disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      {open && !manual ? <NumberWheel label={label} values={values} initialValue={wheelValue} onChange={setDraft} compact autoFocus /> : <input aria-label={label} inputMode={step < 1 ? "decimal" : "numeric"} value={open ? manualText : text} readOnly={!manual} disabled={disabled} autoFocus={manual} onClick={activate} onKeyDown={(e) => { if (!open && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); activate(); } }} onChange={(e) => { if (open) { setManualText(e.target.value); const n = Number(e.target.value.replace(",", ".")); if (Number.isFinite(n)) setDraft(n); } }} className="h-11 w-full min-w-0 cursor-pointer bg-transparent text-center font-display text-lg font-bold text-foreground outline-hidden" />}
      <button type="button" aria-label={`${t("Increase")}: ${label}`} disabled={disabled || selected >= max} onClick={() => shift(1)} className="flex h-11 items-center justify-center text-primary disabled:opacity-30"><Plus className="h-4 w-4" /></button>
    </div>
    {open ? <div className="mt-1 flex flex-wrap justify-center gap-1 normal-case">
      <button type="button" aria-label={`${t(manual ? "Number wheel" : "Type value")}: ${label}`} onClick={() => { setManual(!manual); setManualText(String(draft)); setWheelValue(Math.max(min, Math.min(max, draft))); }} className="flex h-9 w-9 items-center justify-center text-muted-foreground"><Keyboard className="h-4 w-4" /></button>
      <Button type="button" size="sm" variant="ghost" className="px-2 text-xs" onClick={() => setOpen(false)}>{t("Cancel")}</Button>
      <Button type="button" size="sm" className="px-2 text-xs" onClick={() => { change(manual ? manualText : String(draft), true); setOpen(false); }}>{t("Done")}</Button>
    </div> : null}
  </div>;
}