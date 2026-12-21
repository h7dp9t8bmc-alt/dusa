import { describe, expect, it } from "vitest";
import { exerciseSummaryPerTraining, improvementsPerTraining, lastEntry, totalVolume, trainingsPerWeek, overallTrainingPoints, type SetRow } from "@/lib/workout";

const s = (training_id: string, set_number: number, completed_at: string, weight = 50): SetRow => ({
  training_id,
  exercise_id: "e1",
  set_number,
  reps: 10,
  weight,
  completed_at,
});

describe("workout rules", () => {
  it("overall progress preserves session totals in chronological order without mixing cardio with strength", () => {
    const rows = overallTrainingPoints([
      { training_id: "later", started_at: "2026-05-02T10:00:00Z", volume: 1200, sets: 3, reps: 25, cardio_minutes: 30.5 },
      { training_id: "earlier", started_at: "2026-05-01T10:00:00Z", volume: 1000, sets: 2, reps: 20, cardio_minutes: 0 },
    ], "de");
    expect(rows.map(({ training_id, volume, sets, reps, cardio_minutes }) => ({ training_id, volume, sets, reps, cardio_minutes }))).toEqual([
      { training_id: "earlier", volume: 1000, sets: 2, reps: 20, cardio_minutes: 0 },
      { training_id: "later", volume: 1200, sets: 3, reps: 25, cardio_minutes: 30.5 },
    ]);
    expect(overallTrainingPoints([], "de")).toEqual([]);
  });
  it("volume is reps times weight summed", () => {
    expect(totalVolume([{ reps: 10, weight: 50 }, { reps: 5, weight: 100 }])).toBe(1000);
  });

  it("last entry is the most recent previous training's sets, excluding the current one", () => {
    const sets = [
      s("old", 1, "2026-01-01T10:00:00Z", 40),
      s("prev", 2, "2026-02-01T10:05:00Z", 60),
      s("prev", 1, "2026-02-01T10:00:00Z", 55),
      s("now", 1, "2026-03-01T10:00:00Z", 70),
    ];
    const last = lastEntry(sets, "now");
    expect(last.map((x) => x.weight)).toEqual([55, 60]);
  });

  it("last entry is empty when exercise never done before", () => {
    expect(lastEntry([s("now", 1, "2026-03-01T10:00:00Z")], "now")).toEqual([]);
  });

  it("counts trainings per week", () => {
    const now = new Date(2026, 10, 30, 12); // Monday
    const res = trainingsPerWeek(
      [new Date(2026, 10, 30, 9).toISOString(), new Date(2026, 10, 25).toISOString(), new Date(2026, 10, 24).toISOString()],
      2,
      now,
    );
    expect(res.map((r) => r.count)).toEqual([2, 1]);
  });
});

describe("exerciseSummaryPerTraining", () => {
  it("groups per training with set count, average reps and best weight", () => {
    const rows: SetRow[] = [
      { ...s("t2", 1, "2026-05-02T10:00:00Z", 70), reps: 6 },
      { ...s("t1", 1, "2026-05-01T10:00:00Z", 50), reps: 10 },
      { ...s("t1", 2, "2026-05-01T10:05:00Z", 60), reps: 7 },
      { ...s("t1", 3, "2026-05-01T10:10:00Z", 55), exercise_id: "other" },
    ];
    const r = exerciseSummaryPerTraining(rows, "e1");
    expect(r.map(({ sets, avgReps, maxWeight }) => ({ sets, avgReps, maxWeight }))).toEqual([
      { sets: 2, avgReps: 8.5, maxWeight: 60 },
      { sets: 1, avgReps: 6, maxWeight: 70 },
    ]);
  });
});

describe("improvementsPerTraining", () => {
  const r = (t: string, at: string, weight: number, reps: number, ex = "e1"): SetRow => ({ training_id: t, exercise_id: ex, set_number: 1, reps, weight, completed_at: at });
  it("counts more reps, more weight, and more weight with fewer reps; not first time or regressions", () => {
    const res = improvementsPerTraining([
      r("t1", "2026-05-01T10:00:00Z", 50, 10), r("t1", "2026-05-01T10:01:00Z", 20, 10, "e2"),
      r("t2", "2026-05-02T10:00:00Z", 50, 12), r("t2", "2026-05-02T10:01:00Z", 15, 12, "e2"),
      r("t3", "2026-05-03T10:00:00Z", 55, 8),
    ]);
    expect(res.map((x) => x.improvements)).toEqual([0, 1, 1]);
  });
});
