import { z } from "zod";

// Periodization rules from the owner's textbook data. Pure helpers, no I/O.
export const goals = ["max_strength", "hypertrophy", "strength_endurance"] as const;
export type Goal = typeof goals[number];

/** Repetition range per phase goal. */
export const goalInfo: Record<Goal, { label: string; minReps: number; maxReps: number }> = {
  max_strength: { label: "Maximal strength", minReps: 3, maxReps: 6 },
  hypertrophy: { label: "Hypertrophy", minReps: 6, maxReps: 12 },
  strength_endurance: { label: "Strength endurance", minReps: 13, maxReps: 20 },
};

/** A mesocycle lasts 4–8 weeks; a macrocycle 6–12 months, counted here as 26–52 weeks. */
export const PHASE_WEEKS_MIN = 4;
export const PHASE_WEEKS_MAX = 8;
export const MACRO_WEEKS_MIN = 26;
export const MACRO_WEEKS_MAX = 52;
export const deloadIntervals = [4, 5] as const;

export const phaseSchema = z.object({
  goal: z.enum(goals),
  weeks: z.number().int().min(PHASE_WEEKS_MIN).max(PHASE_WEEKS_MAX),
  deload_every: z.union([z.literal(4), z.literal(5)]),
}).refine((p) => p.deload_every <= p.weeks);
export type Phase = z.infer<typeof phaseSchema>;

/** Sets in a deload week: half, rounded up (3 → 2, 5 → 3, 7 → 4), never below one. */
export function deloadSets(sets: number): number {
  return Math.max(1, Math.ceil(sets / 2));
}

/** Lowest deload weight: 10 % below the planned weight, in 0.5 kg steps. */
export function deloadMinWeight(weight: number): number {
  return Math.round(weight * 0.9 * 2) / 2;
}

type DraftSet = { reps: number; weight: number };

/**
 * Start values for an exercise in a deload week: half the sets (rounded up) at 10 % less weight,
 * based on the last session, else on the plan. A last session from this same week was already a
 * deload session and is repeated unchanged. Null when there is nothing to base it on.
 */
export function deloadDraft(
  planned: { sets: number; reps: number; weight: number } | null,
  last: (DraftSet & { completed_at: string })[],
  weekStart: Date,
): DraftSet[] | null {
  if (!planned && last.length === 0) return null;
  if (last.some((s) => new Date(s.completed_at) >= weekStart)) return last.map((s) => ({ reps: s.reps, weight: Number(s.weight) }));
  const count = deloadSets(planned?.sets ?? last.length);
  return Array.from({ length: count }, (_, i) => {
    const base = last[i] ?? (planned ? { reps: planned.reps, weight: planned.weight } : last[last.length - 1]);
    return { reps: base?.reps ?? 0, weight: deloadMinWeight(Number(base?.weight ?? 0)) };
  });
}

export type CycleWeek = {
  /** 1-based week (microcycle) within the whole macrocycle. */
  number: number;
  phaseIndex: number;
  goal: Goal;
  weekInPhase: number;
  phaseWeeks: number;
  deload: boolean;
};

/** Every week of a macrocycle in order; each phase's deload falls on every 4th or 5th of its weeks. */
export function cycleWeeks(phases: Phase[]): CycleWeek[] {
  const weeks: CycleWeek[] = [];
  phases.forEach((phase, phaseIndex) => {
    for (let w = 1; w <= phase.weeks; w++) {
      weeks.push({ number: weeks.length + 1, phaseIndex, goal: phase.goal, weekInPhase: w, phaseWeeks: phase.weeks, deload: w % phase.deload_every === 0 });
    }
  });
  return weeks;
}

export function totalWeeks(phases: Phase[]): number {
  return phases.reduce((sum, p) => sum + p.weeks, 0);
}

export function macroLength(weeks: number): "short" | "ok" | "long" {
  return weeks < MACRO_WEEKS_MIN ? "short" : weeks > MACRO_WEEKS_MAX ? "long" : "ok";
}

function dayNumber(year: number, month: number, day: number): number {
  return Math.round(Date.UTC(year, month, day) / 86_400_000);
}

function parseDate(value: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? [Number(m[1]), Number(m[2]) - 1, Number(m[3])] : null;
}

/** First day (local) of the given 1-based week of a cycle starting on `startDate` (YYYY-MM-DD). */
export function weekStartDate(startDate: string, week: number): Date | null {
  const d = parseDate(startDate);
  return d ? new Date(d[0], d[1], d[2] + (week - 1) * 7) : null;
}

/** The week of the cycle that contains `today`; null before the start or after the last week. */
export function currentWeek(startDate: string, phases: Phase[], today: Date): CycleWeek | null {
  const d = parseDate(startDate);
  if (!d) return null;
  const days = dayNumber(today.getFullYear(), today.getMonth(), today.getDate()) - dayNumber(d[0], d[1], d[2]);
  if (days < 0) return null;
  return cycleWeeks(phases)[Math.floor(days / 7)] ?? null;
}

/** The running cycle and its current week; with several running, the one that started last. */
export function activeWeek<C extends { start_date: string; phases: Phase[] }>(cycles: C[], today: Date): { cycle: C; week: CycleWeek } | null {
  const running = cycles
    .map((cycle) => ({ cycle, week: currentWeek(cycle.start_date, cycle.phases, today) }))
    .filter((x): x is { cycle: C; week: CycleWeek } => x.week !== null)
    .sort((a, b) => b.cycle.start_date.localeCompare(a.cycle.start_date));
  return running[0] ?? null;
}
