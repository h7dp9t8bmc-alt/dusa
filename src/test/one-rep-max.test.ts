import { describe, expect, it } from "vitest";
import { oneRepMax, repTable } from "@/lib/one-rep-max";

describe("1RM estimate", () => {
  it("returns the lifted weight for a single rep", () => {
    expect(oneRepMax(100, 1)).toBe(100);
  });
  it("uses weight × (1 + reps / 30) for several reps", () => {
    expect(oneRepMax(100, 5)).toBe(116.7);
    expect(oneRepMax(80, 10)).toBe(106.7);
    expect(oneRepMax(60, 30)).toBe(120);
  });
  it("gives no result without a weight or reps", () => {
    expect(oneRepMax(0, 5)).toBeNull();
    expect(oneRepMax(100, 0)).toBeNull();
    expect(oneRepMax(Number.NaN, 5)).toBeNull();
  });
});

describe("Rep table", () => {
  it("lists reps 1 to 20 with 1 rep at 100%", () => {
    const rows = repTable(100, 5);
    expect(rows.map((r) => r.reps)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1));
    expect(rows[0]?.percent).toBe(100);
    expect(rows[19]?.percent).toBe(60);
  });
  it("shows the entered weight under the entered rep count", () => {
    expect(repTable(100, 5)[4]?.weight).toBe(100);
    expect(repTable(80, 10)[9]?.weight).toBe(80);
  });
  it("derives the other weights from the 1RM in 0.5 kg steps", () => {
    const rows = repTable(100, 5);
    expect(rows[0]?.weight).toBe(116.5);
    expect(rows[9]?.weight).toBe(87.5);
  });
  it("keeps the percentages but no weights before a lift is entered", () => {
    const rows = repTable(0, 0);
    expect(rows[0]).toEqual({ reps: 1, percent: 100, weight: null });
  });
});
