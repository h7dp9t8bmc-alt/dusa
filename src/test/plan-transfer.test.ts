import { describe, expect, it } from "vitest";
import { parsePlan, planDocument, serializePlan, sharePlanUrl, type PlanDocument } from "@/lib/plan-transfer";

const document: PlanDocument = { version: 1, name: "Push & Pull", exercises: [
  { name: "Bench press", sets: 3, reps: 8, weight: 62.5 },
  { name: "Rudern – Rücken", sets: 4, reps: 12, weight: 40 },
] };

describe("JSON plan transfer", () => {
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