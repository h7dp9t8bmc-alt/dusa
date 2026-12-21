import { describe, expect, it } from "vitest";
import { bodyAreas, exercisesForGroup, matchingExercise, exerciseCatalog, exerciseLabel } from "@/lib/exercise-catalog";

describe("muscle-group exercise selection", () => {
  it("lists arms, abs and back under upper body and hips and legs under lower body", () => {
    expect(bodyAreas[0].groups).toEqual(expect.arrayContaining(["Arms", "Abs", "Back muscles"]));
    expect(bodyAreas[1].groups).toEqual(expect.arrayContaining(["Hips & glutes", "Legs – front thighs", "Legs – back thighs", "Legs – calves"]));
  });
  it("offers only the selected group's exercises and gives each group multiple choices", () => {
    expect(exercisesForGroup("Arms").map((entry) => entry.name)).toContain("Hammer curl");
    expect(exercisesForGroup("Arms").map((entry) => entry.name)).not.toContain("Squat");
    for (const area of bodyAreas) for (const group of area.groups) expect(exercisesForGroup(group).length).toBeGreaterThan(1);
  });
  it("reuses an existing exercise in either language rather than duplicating it", () => {
    const squat = exerciseCatalog.find((entry) => entry.name === "Squat")!;
    expect(matchingExercise(squat, [{ id: "own", name: " Kniebeugen " }])?.id).toBe("own");
    expect(matchingExercise(squat, [{ id: "own", name: "SQUAT" }])?.id).toBe("own");
    expect(matchingExercise(squat, [{ id: "other", name: "Leg press" }])).toBeUndefined();
  });
  it("displays catalog exercises bilingually without changing individual names", () => {
    expect(exerciseLabel("Squat", "de")).toBe("Kniebeugen");
    expect(exerciseLabel("Kniebeugen", "en")).toBe("Squat");
    expect(exerciseLabel("My special exercise", "de")).toBe("My special exercise");
  });
});
