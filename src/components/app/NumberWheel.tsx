import { usePreferences } from "./PreferencesProvider";
import { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";

const ROW_HEIGHT = 44;

export function NumberWheel({ label, values, initialValue, onChange, autoFocus = false }: {
  label: string;
  values: number[];
  initialValue: number;
  onChange: (value: number) => void;
  autoFocus?: boolean;
}) {
  const { t } = usePreferences();
  const initialIndex = Math.max(0, values.indexOf(initialValue));
  const [index, setIndex] = useState(initialIndex);
  const ref = useRef<HTMLDivElement>(null);
  const current = values[index] ?? initialValue;

  useEffect(() => {
    const wheel = ref.current;
    if (!wheel) return;
    wheel.scrollTop = initialIndex * ROW_HEIGHT;
    if (autoFocus) wheel.focus({ preventScroll: true });
  }, [initialIndex, autoFocus]);

  function select(nextIndex: number) {
    const bounded = Math.max(0, Math.min(values.length - 1, nextIndex));
    const next = values[bounded];
    if (next === undefined) return;
    setIndex(bounded);
    onChange(next);
    if (ref.current) ref.current.scrollTop = bounded * ROW_HEIGHT;
  }

  return (
    <div className="min-w-0 flex-1">
      <p className="mb-2 text-center text-sm font-bold uppercase text-muted-foreground">{label}</p>
      <div className="number-wheel-frame">
        <div className="number-wheel-selection" aria-hidden="true" />
        <div
          ref={ref}
          role="spinbutton"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={values[0]}
          aria-valuemax={values.at(-1)}
          aria-valuenow={current}
          aria-valuetext={`${current} ${label}`}
          className="number-wheel"
          data-vaul-no-drag
          onScroll={(event) => {
            const nextIndex = Math.max(0, Math.min(values.length - 1, Math.round(event.currentTarget.scrollTop / ROW_HEIGHT)));
            const next = values[nextIndex];
            if (next === undefined) return;
            setIndex(nextIndex);
            onChange(next);
          }}
          onKeyDown={(event) => {
            const offsets: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -10, PageDown: 10 };
            const offset = offsets[event.key];
            if (offset !== undefined || event.key === "Home" || event.key === "End") {
              event.preventDefault();
              select(event.key === "Home" ? 0 : event.key === "End" ? values.length - 1 : index + (offset ?? 0));
            }
          }}
        >
          {values.map((value, i) => (
            <div key={value} aria-hidden="true" className="number-wheel-row" onClick={() => select(i)}>
              <span data-distance={Math.max(-3, Math.min(3, i - index))}>{value}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <button type="button" aria-label={`${t("Decrease")}: ${label}`} disabled={index === 0} onClick={() => select(index - 1)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary disabled:opacity-30"><Minus className="h-5 w-5" /></button>
        <span className="font-display text-xl font-bold tabular-nums" aria-hidden="true">{current}</span>
        <button type="button" aria-label={`${t("Increase")}: ${label}`} disabled={index === values.length - 1} onClick={() => select(index + 1)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary disabled:opacity-30"><Plus className="h-5 w-5" /></button>
      </div>
    </div>
  );
}