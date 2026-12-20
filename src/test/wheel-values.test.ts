import { describe, expect, it } from "vitest";
import { wheelValues } from "@/lib/wheel-values";

describe("Set wheel values", () => {
  it("keeps weight increments at 2.5 kg and includes zero", () => {
    expect(wheelValues(60, 2.5, 500).slice(0, 4)).toEqual([0, 2.5, 5, 7.5]);
  });
  it("preserves existing weights between wheel increments", () => {
    const values = wheelValues(61.25, 2.5, 500);
    expect(values.slice(values.indexOf(61.25) - 1, values.indexOf(61.25) + 2)).toEqual([60, 61.25, 62.5]);
  });
  it("preserves targets above the usual wheel range", () => {
    expect(wheelValues(125, 1, 100).at(-1)).toBe(125);
    expect(wheelValues(612.5, 2.5, 500).at(-1)).toBe(612.5);
  });
});