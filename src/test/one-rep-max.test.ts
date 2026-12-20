import { describe, expect, it } from "vitest";
import { oneRepMax, repTable } from "@/lib/one-rep-max";

describe("1RM estimate", () => {
  it("returns the lifted weight for a single rep", () => {
    expect(oneRepMax(100, 1)).toBe(100);
  });
  it("divides the weight by the textbook percent for its rep count", () => {
    expect(oneRepMax(86, 5)).toBe(100);
    expect(oneRepMax(100, 5)).toBe(116.3);
    expect(oneRepMax(60, 15)).toBe(100);
  });
  it("gives no result without a weight, without reps or above 20 reps", () => {
    expect(oneRepMax(0, 5)).toBeNull();
    expect(oneRepMax(100, 0)).toBeNull();
    expect(oneRepMax(100, 21)).toBeNull();
    expect(oneRepMax(Number.NaN, 5)).toBeNull();
  });
});

describe("Rep table", () => {
  it("shows the textbook percentages for reps 1 to 15", () => {
    expect(repTable(0, 0).slice(0, 15).map((r) => r.percent)).toEqual([
      100, 96, 92, 89, 86, 84, 81, 79, 76, 74, 71, 68, 66, 63, 60,
    ]);
  });
  it("continues down to 20 reps", () => {
    const rows = repTable(0, 0);
    expect(rows.map((r) => r.reps)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(rows.slice(15).map((r) => r.percent)).toEqual([57, 55, 52, 50, 47]);
  });
  it("shows the entered weight under the entered rep count", () => {
    expect(repTable(100, 5)[4]?.weight).toBe(100);
    expect(repTable(80, 10)[9]?.weight).toBe(80);
  });
  it("derives the other weights from the 1RM in 0.5 kg steps", () => {
    const rows = repTable(86, 5);
    expect(rows[0]?.weight).toBe(100);
    expect(rows[14]?.weight).toBe(60);
    expect(rows[1]?.weight).toBe(96);
  });
  it("keeps the percentages but no weights before a lift is entered", () => {
    expect(repTable(0, 0)[0]).toEqual({ reps: 1, percent: 100, weight: null });
  });
});
