import { describe, expect, it } from "vitest";
import { activeWeek, currentWeek, cycleWeeks, deloadMinWeight, deloadSets, goalInfo, macroLength, phaseSchema, weekStartDate, type Phase } from "@/lib/cycles";

const hyper5: Phase = { goal: "hypertrophy", weeks: 5, deload_every: 5 };
const max8: Phase = { goal: "max_strength", weeks: 8, deload_every: 4 };

describe("Training cycles", () => {
  it("halves the sets in a deload week and rounds up", () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(deloadSets)).toEqual([1, 1, 2, 2, 3, 3, 4]);
  });
  it("lowers the deload weight by at most 10 %", () => {
    expect(deloadMinWeight(100)).toBe(90);
    expect(deloadMinWeight(62.5)).toBe(56.5);
  });
  it("uses the rep ranges of the three goals", () => {
    expect([goalInfo.max_strength.minReps, goalInfo.max_strength.maxReps]).toEqual([3, 6]);
    expect([goalInfo.hypertrophy.minReps, goalInfo.hypertrophy.maxReps]).toEqual([6, 12]);
    expect([goalInfo.strength_endurance.minReps, goalInfo.strength_endurance.maxReps]).toEqual([13, 20]);
  });
  it("allows mesocycles of 4 to 8 weeks with a deload every 4th or 5th week", () => {
    expect(phaseSchema.safeParse({ goal: "hypertrophy", weeks: 3, deload_every: 4 }).success).toBe(false);
    expect(phaseSchema.safeParse({ goal: "hypertrophy", weeks: 9, deload_every: 4 }).success).toBe(false);
    expect(phaseSchema.safeParse({ goal: "hypertrophy", weeks: 4, deload_every: 5 }).success).toBe(false);
    expect(phaseSchema.safeParse({ goal: "hypertrophy", weeks: 6, deload_every: 3 }).success).toBe(false);
    expect(phaseSchema.safeParse(hyper5).success).toBe(true);
    expect(phaseSchema.safeParse(max8).success).toBe(true);
  });
  it("places the deload in every 4th or 5th week of a phase", () => {
    const weeks = cycleWeeks([hyper5, max8]);
    expect(weeks).toHaveLength(13);
    expect(weeks.filter((w) => w.deload).map((w) => w.number)).toEqual([5, 9, 13]);
    expect(weeks[5]).toEqual({ number: 6, phaseIndex: 1, goal: "max_strength", weekInPhase: 1, phaseWeeks: 8, deload: false });
  });
  it("treats 6 to 12 months as the macrocycle length", () => {
    expect([25, 26, 52, 53].map(macroLength)).toEqual(["short", "ok", "ok", "long"]);
  });
  it("finds the current week from the start date", () => {
    expect(currentWeek("2026-01-05", [hyper5, max8], new Date(2026, 0, 4))).toBeNull();
    expect(currentWeek("2026-01-05", [hyper5, max8], new Date(2026, 0, 5))?.number).toBe(1);
    expect(currentWeek("2026-01-05", [hyper5, max8], new Date(2026, 1, 8))).toMatchObject({ number: 5, deload: true, goal: "hypertrophy" });
    expect(currentWeek("2026-01-05", [hyper5, max8], new Date(2026, 1, 9))).toMatchObject({ number: 6, deload: false, goal: "max_strength" });
    expect(currentWeek("2026-01-05", [hyper5, max8], new Date(2026, 3, 6))).toBeNull();
    expect(weekStartDate("2026-01-05", 6)).toEqual(new Date(2026, 1, 9));
  });
  it("picks the running cycle that started last", () => {
    const cycles = [
      { name: "old", start_date: "2025-12-01", phases: [max8] },
      { name: "new", start_date: "2026-01-05", phases: [hyper5] },
      { name: "future", start_date: "2026-06-01", phases: [hyper5] },
    ];
    expect(activeWeek(cycles, new Date(2026, 0, 12))?.cycle.name).toBe("new");
    expect(activeWeek(cycles, new Date(2027, 0, 12))).toBeNull();
  });
});
