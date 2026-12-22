import { describe, expect, it } from "vitest";
import { intervalPosition, timerClock, validIntervals } from "@/lib/interval-timer";

describe("Circuit timer", () => {
  it.each([30, 60, 120])("signals every %s seconds without rest", (work) => {
    const settings = { work, rest: 0, rounds: 3 };
    expect(intervalPosition(work * 1000 - 1, settings).boundary).toBe(0);
    expect(intervalPosition(work * 1000, settings)).toMatchObject({ boundary: 1, round: 2, remaining: work * 1000 });
    expect(intervalPosition(work * 3000, settings)).toMatchObject({ done: true, boundary: 3, remaining: 0 });
  });
  it("alternates work/rest and completes without a trailing rest", () => {
    const settings = { work: 30, rest: 15, rounds: 2 };
    expect(intervalPosition(30000, settings)).toMatchObject({ resting: true, round: 1, remaining: 15000, boundary: 1 });
    expect(intervalPosition(45000, settings)).toMatchObject({ resting: false, round: 2, remaining: 30000, boundary: 2 });
    expect(intervalPosition(100000, settings)).toMatchObject({ done: true, remaining: 0, total: 75000, boundary: 3 });
  });
  it("validates whole seconds and rounds including optional zero rest", () => {
    expect(validIntervals({ work: 30, rest: 0, rounds: 10 })).toBe(true);
    for (const settings of [{ work: 0, rest: 0, rounds: 10 }, { work: 30, rest: -1, rounds: 10 }, { work: 30, rest: 0, rounds: 0 }, { work: 1.5, rest: 0, rounds: 2 }, { work: 3601, rest: 0, rounds: 2 }, { work: 30, rest: 0, rounds: 101 }]) expect(validIntervals(settings)).toBe(false);
  });
  it("formats watch and countdown correctly", () => {
    expect(timerClock(30500)).toBe("00:30");
    expect(timerClock(30500, true)).toBe("00:31");
    expect(timerClock(3661000)).toBe("1:01:01");
  });
});