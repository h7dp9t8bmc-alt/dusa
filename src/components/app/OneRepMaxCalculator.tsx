import { usePreferences } from "@/components/app/PreferencesProvider";
import { useState } from "react";
import { Calculator } from "lucide-react";
import { oneRepMax, repTable } from "@/lib/one-rep-max";

const field =
  "h-14 w-full min-w-0 rounded-2xl border border-input bg-background px-4 text-lg text-foreground outline-hidden focus:ring-2 focus:ring-ring";

export function OneRepMaxCalculator({ size = "wide" }: { size?: "small" | "wide" | "large" }) {
  const { t } = usePreferences();
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const kg = Number(weight.replace(",", "."));
  const result = oneRepMax(kg, Number(reps));
  const rows = repTable(kg, Number(reps));
  const entered = Math.floor(Number(reps));
  const cell = (r: number) => `min-w-14 px-2 ${size === "large" ? "py-4" : "py-2"} text-center ${r === entered ? "bg-primary/15 text-primary" : ""}`;
  const head = "sticky left-0 z-10 bg-card py-2 pr-3 text-left text-xs font-normal uppercase text-muted-foreground";

  return (
    <section aria-labelledby="one-rep-max-title" className={`rounded-3xl bg-card ${size === "small" ? "p-3" : size === "large" ? "p-7" : "p-5"}`}>
      <div className="mb-4 flex items-center gap-3">
        <Calculator className="h-8 w-8 shrink-0 text-primary" />
        <h2 id="one-rep-max-title" className="font-display text-2xl font-bold uppercase leading-tight">
          {t("1RM calculator")}
        </h2>
      </div>
      <div className={`grid gap-3 ${size === "small" ? "grid-cols-1" : "grid-cols-2"}`}>
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">{t("Weight (kg)")}</span>
          <input
            className={field}
            inputMode="decimal"
            placeholder="100"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">{t("Reps")}</span>
          <input
            className={field}
            inputMode="numeric"
            placeholder="5"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm uppercase text-muted-foreground">{t("Estimated 1RM")}</span>
        <output aria-live="polite" className={`break-all font-display font-extrabold text-primary ${size === "large" ? "text-5xl" : "text-4xl"}`}>
          {result === null ? "—" : `${result} kg`}
        </output>
      </div>
      <div className="mt-4 overflow-x-auto border-t border-border pt-2" tabIndex={0} role="group" aria-label={t("Weights for 1 to 20 reps")}>
        <table className="border-separate border-spacing-0 whitespace-nowrap text-sm">
          <caption className="sr-only">{t("Percent of the 1RM and weight for 1 to 20 reps")}</caption>
          <tbody>
            <tr>
              <th scope="row" className={head}>{t("Reps")}</th>
              {rows.map((r) => <th key={r.reps} scope="col" className={`${cell(r.reps)} rounded-t-lg font-display text-lg font-bold`}>{r.reps}</th>)}
            </tr>
            <tr>
              <th scope="row" className={head}>%</th>
              {rows.map((r) => <td key={r.reps} className={`${cell(r.reps)} text-muted-foreground`}>{r.percent}%</td>)}
            </tr>
            <tr>
              <th scope="row" className={head}>kg</th>
              {rows.map((r) => <td key={r.reps} className={`${cell(r.reps)} rounded-b-lg font-semibold`}>{r.weight === null ? "—" : r.weight}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
