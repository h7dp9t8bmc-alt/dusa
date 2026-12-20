import { useState } from "react";
import { Calculator } from "lucide-react";
import { oneRepMax } from "@/lib/one-rep-max";

const field =
  "h-14 w-full min-w-0 rounded-2xl border border-input bg-background px-4 text-lg text-foreground outline-hidden focus:ring-2 focus:ring-ring";

export function OneRepMaxCalculator() {
  const [weight, setWeight] = useState("");
  const [reps, setReps] = useState("");
  const result = oneRepMax(Number(weight.replace(",", ".")), Number(reps));

  return (
    <section aria-labelledby="one-rep-max-title" className="rounded-3xl bg-card p-5">
      <div className="mb-4 flex items-center gap-3">
        <Calculator className="h-8 w-8 shrink-0 text-primary" />
        <h2 id="one-rep-max-title" className="font-display text-2xl font-bold uppercase leading-tight">
          1RM calculator
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Weight (kg)</span>
          <input
            className={field}
            inputMode="decimal"
            placeholder="100"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1.5">
          <span className="text-sm text-muted-foreground">Reps</span>
          <input
            className={field}
            inputMode="numeric"
            placeholder="5"
            value={reps}
            onChange={(e) => setReps(e.target.value)}
          />
        </label>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-border pt-4">
        <span className="text-sm uppercase text-muted-foreground">Estimated 1RM</span>
        <output aria-live="polite" className="font-display text-4xl font-extrabold text-primary">
          {result === null ? "—" : `${result} kg`}
        </output>
      </div>
    </section>
  );
}
