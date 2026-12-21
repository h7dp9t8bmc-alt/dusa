import { describe, expect, it } from "vitest";
import { appendSupersetRound, interleaveSets, movePlanBlock, planBlocks } from "@/lib/workout";
import { parsePlan, planDocument, serializePlan } from "@/lib/plan-transfer";

describe("supersets", () => {
  it("adds one set to both exercises without copying completion or saved IDs", () => {
    const a = [{ id: "saved", reps: 5, weight: 0, done: true }];
    const b = [{ reps: 8, weight: 40, done: false }, { reps: 6, weight: 45, done: false }];
    const result = appendSupersetRound([a, b]);
    expect(result.map((rows) => rows.length)).toEqual([2, 3]);
    expect(result[0].at(-1)).toEqual({ reps: 5, weight: 0, done: false });
    expect(result[1].at(-1)).toEqual({ reps: 6, weight: 45, done: false });
    expect(a).toHaveLength(1);
    expect(b).toHaveLength(2);
  });
  const ordered = [
    { id: "Squat", position: 0, superset_group: null },
    { id: "Bench", position: 4, superset_group: "pair" },
    { id: "Row", position: 7, superset_group: "pair" },
    { id: "Curl", position: 8, superset_group: null },
  ];
  it("moves an exercise up and saves sequential ordering without changing the original", () => {
    const moved = movePlanBlock(ordered, 2, -1);
    expect(moved.map((item) => item.id)).toEqual(["Squat", "Curl", "Bench", "Row"]);
    expect(moved.map((item) => item.position)).toEqual([0, 1, 2, 3]);
    expect(ordered.map((item) => item.position)).toEqual([0, 4, 7, 8]);
  });
  it("moves a superset down as a pair while keeping its A/B order", () => {
    expect(movePlanBlock(ordered, 1, 1).map((item) => [item.id, item.superset_group]))
      .toEqual([["Squat", null], ["Curl", null], ["Bench", "pair"], ["Row", "pair"]]);
  });
  it("cannot move past the first or last exercise", () => {
    expect(movePlanBlock(ordered, 0, -1)).toBe(ordered);
    expect(movePlanBlock(ordered, 2, 1)).toBe(ordered);
  });
  it("alternates sets A, B, A, B", () => {
    expect(interleaveSets(["a1", "a2"], ["b1", "b2"]).map((r) => r.value)).toEqual(["a1", "b1", "a2", "b2"]);
  });
  it("puts the extra sets of the longer exercise at the end", () => {
    expect(interleaveSets(["a1", "a2", "a3"], ["b1"]).map((r) => r.value)).toEqual(["a1", "b1", "a2", "a3"]);
  });
  it("groups two linked plan exercises into one superset", () => {
    const blocks = planBlocks([{ id: "1", superset_group: null }, { id: "2", superset_group: "g" }, { id: "3", superset_group: "g" }]);
    expect(blocks.map((b) => b.kind)).toEqual(["single", "superset"]);
  });
  it("keeps supersets in exported and imported plans", () => {
    const item = (id: string, name: string, g: string | null) => ({ id, plan_id: "p", exercise_id: id, position: 0, target_sets: 3, target_reps: 8, target_weight: 50, superset_group: g, exercises: { name } });
    const doc = planDocument({ id: "p", name: "Plan", created_at: "", color: "lime" }, [item("1", "Bench", "g"), item("2", "Row", "g"), item("3", "Squat", null)]);
    expect(parsePlan(serializePlan(doc)).exercises.map((e) => e.superset)).toEqual([0, 0, undefined]);
  });
});
