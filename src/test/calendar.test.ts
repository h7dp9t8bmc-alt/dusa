import { describe, expect, it } from "vitest";
import { monthGrid, nextPlanColor, repeatDays, toPlanColor } from "@/lib/calendar";

describe("Calendar", () => {
  it("lays out a month in six Monday-first weeks", () => {
    const grid = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(grid).toHaveLength(6);
    expect(grid[0]).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(grid[4]?.[3]).toBe("2026-12-31");
    expect(grid[5]?.[6]).toBe("2027-01-10");
  });
  it("repeats a plan on the same weekday", () => {
    expect(repeatDays("2026-12-21", 1)).toEqual(["2026-12-21"]);
    expect(repeatDays("2026-12-21", 4)).toEqual(["2026-12-21", "2026-12-28", "2027-01-04", "2027-01-11"]);
    expect(repeatDays("2026-12-21", 500)).toHaveLength(52);
  });
  it("gives a new plan the least used colour", () => {
    expect(nextPlanColor([])).toBe("lime");
    expect(nextPlanColor(["lime"])).toBe("orange");
    expect(nextPlanColor(["lime", "orange", "blue", "yellow", "pink", "teal", "violet", "red", "lime"])).toBe("orange");
    expect(toPlanColor("nope")).toBe("lime");
  });
});
