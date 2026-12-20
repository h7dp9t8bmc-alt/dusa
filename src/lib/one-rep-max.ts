// Percent of the 1RM that can be lifted for 1–20 reps. Reps 1–15 come from the owner's
// textbook; 16–20 continue its steps of 2–3 points.
export const REP_PERCENTS = [100, 96, 92, 89, 86, 84, 81, 79, 76, 74, 71, 68, 66, 63, 60, 57, 55, 52, 50, 47] as const;

export const REP_TABLE_MAX = REP_PERCENTS.length;

/** Unrounded 1RM: the lifted weight divided by the table's share for that rep count. */
function estimate(weight: number, reps: number): number | null {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0) return null;
  const percent = REP_PERCENTS[Math.floor(reps) - 1];
  return percent === undefined ? null : (weight * 100) / percent;
}

export function oneRepMax(weight: number, reps: number): number | null {
  const max = estimate(weight, reps);
  return max === null ? null : Math.round(max * 10) / 10;
}

export type RepRow = { reps: number; percent: number; weight: number | null };

/** Reps 1–20 with their percent of the 1RM and, once a lift is entered, the weight in 0.5 kg steps. */
export function repTable(weight: number, reps: number): RepRow[] {
  const max = estimate(weight, reps);
  return REP_PERCENTS.map((percent, i) => ({
    reps: i + 1,
    percent,
    weight: max === null ? null : Math.round((max * percent) / 100 * 2) / 2,
  }));
}
