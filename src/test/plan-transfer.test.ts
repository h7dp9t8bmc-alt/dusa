import { describe, expect, it } from "vitest";
import { parsePlan, planDocument, serializePlan, sharePlanUrl, type PlanDocument } from "@/lib/plan-transfer";

const document: PlanDocument = { version: 1, name: "Push & Pull", exercises: [
  { name: "Bench press", sets: 3, reps: 8, weight: 62.5 },
  { name: "Rudern – Rücken", sets: 4, reps: 12, weight: 40 },
] };

describe("JSON plan transfer", () => {
  it.each(["Cardio · Stationary bike", "Cardio · Running / jogging"])("preserves minutes for %s through JSON and share links", (name) => {
    const timed = planDocument({ id: "p", name: "Cardio training", created_at: "2026-12-21", color: "lime" }, [{
      id: "i", plan_id: "p", exercise_id: "e", position: 0, target_sets: 1, target_reps: 1, target_weight: 0,
      superset_group: null, duration_minutes: 30, exercises: { name },
    }]);
    expect(parsePlan(serializePlan(timed)).exercises[0]).toEqual({ name, sets: 1, reps: 1, weight: 0, duration_minutes: 30 });
    expect(parsePlan(sharePlanUrl(timed, "https://example.com"))).toEqual(timed);
  });
  it("preserves cardio minutes in exports and sharing links without replacing them with reps", () => {
    const timed = planDocument({ id: "p", name: "Cardio", created_at: "2026-12-21", color: "lime" }, [{
      id: "i", plan_id: "p", exercise_id: "e", position: 0, target_sets: 1, target_reps: 1, target_weight: 0,
      superset_group: null, duration_minutes: 7.5, exercises: { name: "Warm-up · Treadmill" },
    }]);
    expect(parsePlan(sharePlanUrl(timed, "https://example.com")).exercises[0]?.duration_minutes).toBe(7.5);
    expect(parsePlan(serializePlan(timed))).toEqual(timed);
  });
  it("rejects invalid durations and cardio supersets on import", () => {
    for (const fields of [{ duration_minutes: 0 }, { duration_minutes: -1 }, { duration_minutes: 601 }, { duration_minutes: 5, superset: 0 }]) {
      expect(() => parsePlan(JSON.stringify({ version: 1, name: "Cardio", exercises: [{ name: "Warm-up · Treadmill", sets: 1, reps: 1, weight: 0, ...fields }] }))).toThrow();
    }
  });
  it("preserves ordered exercises, sets, reps and fractional weights in JSON", () => {
    expect(parsePlan(serializePlan(document))).toEqual(document);
  });
  it("preserves Unicode and special characters in a sharing link", () => {
    expect(parsePlan(sharePlanUrl(document, "https://example.com"))).toEqual(document);
  });
  it("exports only plan targets, without account IDs or workout history", () => {
    expect(planDocument({ id: "private-plan", name: "Strength", created_at: "2026-12-01", color: "lime" }, [{
      id: "private-item", plan_id: "private-plan", exercise_id: "private-exercise", position: 0,
      target_sets: 3, target_reps: 8, target_weight: 62.5, superset_group: null, exercises: { name: "Bench press" },
    }])).toEqual({ version: 1, name: "Strength", exercises: [{ name: "Bench press", sets: 3, reps: 8, weight: 62.5 }] });
  });
  it("ignores supplied IDs so an import cannot target another user's rows", () => {
    expect(parsePlan(JSON.stringify({ ...document, user_id: "other-user", id: "existing-plan" }))).toEqual(document);
  });
  it.each(["not JSON", '{"version":1}', JSON.stringify({ ...document, version: 2 })])("rejects malformed and unsupported documents: %s", (text) => {
    expect(() => parsePlan(text)).toThrow();
  });
  it.each([{ sets: 0 }, { reps: 1.5 }, { weight: -1 }])("rejects invalid targets: %j", (targets) => {
    expect(() => parsePlan(JSON.stringify({ ...document, exercises: [{ name: "Bench press", sets: 3, reps: 8, weight: 50, ...targets }] }))).toThrow();
  });
  it("allows an empty plan", () => {
    expect(parsePlan(JSON.stringify({ ...document, exercises: [] })).exercises).toEqual([]);
  });
  it("rejects oversized input", () => {
    expect(() => parsePlan(" ".repeat(100001))).toThrow("100 KB");
  });
  it("rejects oversized links rather than producing a truncated share", () => {
    const large = { ...document, exercises: Array.from({ length: 100 }, () => ({ name: "a".repeat(200), sets: 3, reps: 8, weight: 50 })) };
    expect(() => sharePlanUrl(large, "https://example.com")).toThrow("too large");
  });
});