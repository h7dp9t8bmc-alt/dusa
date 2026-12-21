import { describe, expect, it } from "vitest";
import { goalInfo, goals } from "@/lib/cycles";
import { catalogEntry } from "@/lib/exercise-catalog";
import { templatePlans, templateSplits, templateTargets, templateTypes, toTemplateSplit } from "@/lib/plan-templates";

describe("ready-made plan templates", () => {
  it("offers three goals, five exercise types and no split, 2-day and 3-day split", () => {
    expect(goals).toEqual(["max_strength", "hypertrophy", "strength_endurance"]);
    expect(templateTypes.map((type) => type.id)).toEqual(["machine", "cable", "free", "bodyweight", "mixed"]);
    expect(templateSplits.map((split) => split.id)).toEqual([1, 2, 3]);
  });
  it("keeps the repetitions inside the range of each goal", () => {
    for (const goal of goals) {
      expect(templateTargets[goal].reps).toBeGreaterThanOrEqual(goalInfo[goal].minReps);
      expect(templateTargets[goal].reps).toBeLessThanOrEqual(goalInfo[goal].maxReps);
    }
  });
  it("creates one plan per split day with catalog exercises of the chosen type", () => {
    for (const goal of goals) for (const type of templateTypes) for (const split of templateSplits) {
      const plans = templatePlans(goal, type.id, split.id);
      expect(plans).toHaveLength(split.id);
      for (const plan of plans) {
        expect(plan.document.exercises.length).toBeGreaterThanOrEqual(4);
        expect(new Set(plan.document.exercises.map((exercise) => exercise.name)).size).toBe(plan.document.exercises.length);
        for (const exercise of plan.document.exercises) {
          const entry = catalogEntry(exercise.name);
          expect(entry, exercise.name).toBeDefined();
          if (type.id !== "mixed") expect(entry?.type, exercise.name).toBe(type.id);
          expect(exercise).toMatchObject({ ...templateTargets[goal], weight: 0 });
        }
      }
    }
  });
  it("uses several exercise types in mixed plans and names plans by goal, type and day", () => {
    const plans = templatePlans("hypertrophy", "mixed", 3);
    expect(new Set(plans.flatMap((plan) => plan.document.exercises.map((exercise) => catalogEntry(exercise.name)?.type))).size).toBeGreaterThan(1);
    expect(plans.map((plan) => plan.document.name)).toEqual(["Hypertrophy · Mixed · Push", "Hypertrophy · Mixed · Pull", "Hypertrophy · Mixed · Legs"]);
  });
  it("falls back to no split for an unknown split value", () => {
    expect(toTemplateSplit("9")).toBe(1);
    expect(toTemplateSplit("3")).toBe(3);
  });
});
