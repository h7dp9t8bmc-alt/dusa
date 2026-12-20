// Epley estimate: weight × (1 + reps / 30). One rep is the lifted weight itself.
function estimate(weight: number, reps: number): number | null {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps < 1) return null;
  const whole = Math.floor(reps);
  return whole === 1 ? weight : weight * (1 + whole / 30);
}

export function oneRepMax(weight: number, reps: number): number | null {
  const max = estimate(weight, reps);
  return max === null ? null : Math.round(max * 10) / 10;
}

/** Share of the 1RM that can be lifted for this many reps: the same formula, reversed. */
export function repShare(reps: number): number {
  return reps <= 1 ? 1 : 1 / (1 + reps / 30);
}

export const REP_TABLE_MAX = 20;

export type RepRow = { reps: number; percent: number; weight: number | null };

/** Reps 1–20 with their percent of the 1RM and, once a lift is entered, the weight in 0.5 kg steps. */
export function repTable(weight: number, reps: number): RepRow[] {
  const max = estimate(weight, reps);
  return Array.from({ length: REP_TABLE_MAX }, (_, i) => {
    const share = repShare(i + 1);
    return {
      reps: i + 1,
      percent: Math.round(share * 100),
      weight: max === null ? null : Math.round(max * share * 2) / 2,
    };
  });
}
