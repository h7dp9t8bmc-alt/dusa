import { useMemo, useState } from "react";
import { Minus, Plus, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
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
    const next = Math.max(min, Math.min(max, Math.round((current + direction * step) * 100) / 100));
    change(String(next), true);
  }
  return <div className="mt-1 min-w-0" data-vaul-no-drag>
    <div className="grid grid-cols-[32px_minmax(0,1fr)_32px] items-center rounded-lg bg-muted">
      <button type="button" aria-label={`${t("Decrease")}: ${label}`} disabled={disabled || current <= min} onClick={() => shift(-1)} className="flex h-11 items-center justify-center text-primary disabled:opacity-30"><Minus className="h-4 w-4" /></button>
      <input aria-label={label} inputMode={step < 1 ? "decimal" : "numeric"} value={text} disabled={disabled} onChange={(e) => change(e.target.value)} onBlur={() => onCommit?.(text)} className="h-11 w-full min-w-0 bg-transparent text-center font-display text-lg font-bold text-foreground outline-hidden" />
      <button type="button" aria-label={`${t("Increase")}: ${label}`} disabled={disabled || current >= max} onClick={() => shift(1)} className="flex h-11 items-center justify-center text-primary disabled:opacity-30"><Plus className="h-4 w-4" /></button>
    </div>
    <Popover modal open={open} onOpenChange={(next) => { if (next) setDraft(current); setOpen(next); }}>
      <PopoverTrigger asChild><button type="button" disabled={disabled} aria-label={`${t("Number wheel")}: ${label}`} className="flex min-h-9 w-full items-center justify-center gap-1 text-xs normal-case text-muted-foreground disabled:opacity-30"><SlidersHorizontal className="h-3 w-3" />{t("Number wheel")}</button></PopoverTrigger>
      <PopoverContent className="w-64 rounded-2xl bg-card" onOpenAutoFocus={(e) => e.preventDefault()}>
        <NumberWheel label={label} values={values} initialValue={current} onChange={setDraft} autoFocus />
        <div className="mt-3 flex gap-2"><Button type="button" variant="secondary" onClick={() => setOpen(false)}>{t("Cancel")}</Button><Button type="button" onClick={() => { change(String(draft), true); setOpen(false); }}>{t("Done")}</Button></div>
      </PopoverContent>
    </Popover>
  </div>;
}