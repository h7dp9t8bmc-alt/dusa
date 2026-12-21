// Pure calendar and plan-color helpers (no I/O).

export const planColors = ["lime", "orange", "blue", "yellow", "pink", "teal", "violet", "red"] as const;
export type PlanColor = typeof planColors[number];

/** Display colour per plan colour; data colours, applied as inline styles. */
export const planColorValue: Record<PlanColor, string> = {
  lime: "oklch(0.89 0.2 125)", orange: "oklch(0.72 0.17 45)", blue: "oklch(0.7 0.14 240)", yellow: "oklch(0.86 0.16 95)",
  pink: "oklch(0.72 0.19 350)", teal: "oklch(0.78 0.12 185)", violet: "oklch(0.68 0.18 295)", red: "oklch(0.65 0.22 25)",
};
export const planColorNames: Record<PlanColor, string> = {
  lime: "Lime", orange: "Orange", blue: "Blue", yellow: "Yellow", pink: "Pink", teal: "Teal", violet: "Violet", red: "Red",
};

export function toPlanColor(value: string | null | undefined): PlanColor {
  return planColors.find((c) => c === value) ?? "lime";
}

/** Colour for a new plan: the one the fewest existing plans use, so plans stay distinguishable. */
export function nextPlanColor(used: string[]): PlanColor {
  let best: PlanColor = "lime";
  let bestCount = Infinity;
  for (const color of planColors) {
    const count = used.filter((u) => u === color).length;
    if (count < bestCount) { best = color; bestCount = count; }
  }
  return best;
}

/** Local calendar day as YYYY-MM-DD. */
export function isoDay(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function parseDay(iso: string): Date {
  const [y = 1970, m = 1, d = 1] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Six Monday-first weeks covering the month (month is 0-based), including the days around it. */
export function monthGrid(year: number, month: number): string[][] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 6 }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => isoDay(new Date(year, month, 1 - offset + week * 7 + day))));
}

/** The day itself and the same weekday of the following weeks; `weeks` counts the days returned (1–52). */
export function repeatDays(day: string, weeks: number): string[] {
  const start = parseDay(day);
  const count = Math.min(52, Math.max(1, Math.floor(weeks)));
  return Array.from({ length: count }, (_, i) => isoDay(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i * 7)));
}
