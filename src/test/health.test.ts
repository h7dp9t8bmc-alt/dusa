import { describe, expect, it } from "vitest";
import { parseHealthForm } from "@/lib/health";

describe("Health data", () => {
  it("accepts weight, diagnoses and complaints", () => {
    expect(parseHealthForm({ weight: "82,5", diagnoses: " Arthrose ", complaints: "Knieschmerzen" }))
      .toEqual({ weight_kg: 82.5, diagnoses: "Arthrose", complaints: "Knieschmerzen" });
  });
  it("allows leaving every field empty", () => {
    expect(parseHealthForm({ weight: "", diagnoses: "", complaints: "" })).toEqual({ weight_kg: null, diagnoses: "", complaints: "" });
  });
  it("rejects a weight that is not a plausible body weight", () => {
    expect(parseHealthForm({ weight: "abc", diagnoses: "", complaints: "" })).toBeNull();
    expect(parseHealthForm({ weight: "5", diagnoses: "", complaints: "" })).toBeNull();
    expect(parseHealthForm({ weight: "900", diagnoses: "", complaints: "" })).toBeNull();
  });
  it("rejects texts longer than 2000 characters", () => {
    expect(parseHealthForm({ weight: "", diagnoses: "x".repeat(2001), complaints: "" })).toBeNull();
  });
});
