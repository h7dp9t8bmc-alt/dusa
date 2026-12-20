import { describe, expect, it } from "vitest";
import { oneRepMax } from "@/lib/one-rep-max";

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
