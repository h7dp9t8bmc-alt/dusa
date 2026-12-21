import { describe, expect, it } from "vitest";
import { cardioAverage, cardioFields, cardioZones, parseDistance, parseHeartRate, parseWatts } from "@/lib/cardio";

describe("cardio values", () => {
  it("offers base endurance 1 and 2, interval training and HIIT", () => {
    expect(cardioZones.map((zone) => zone.id)).toEqual(["ga1", "ga2", "interval", "hiit"]);
  });
  it("derives the average from time and distance", () => {
    expect(cardioAverage(30, 5)).toEqual({ kmh: 10, pace: "6:00" });
    expect(cardioAverage(45, 20)).toEqual({ kmh: 26.7, pace: "2:15" });
    expect(cardioAverage(30, 0)).toBeNull();
  });
  it("keeps every extra value optional but rejects impossible entries", () => {
    expect(parseDistance("")).toBeUndefined();
    expect(parseDistance("5,5")).toBe(5.5);
    expect(parseDistance("0")).toBeNull();
    expect(parseDistance("abc")).toBeNull();
    expect(parseHeartRate(" ")).toBeUndefined();
    expect(parseHeartRate("142")).toBe(142);
    expect(parseHeartRate("20")).toBeNull();
    expect(parseHeartRate("140,5")).toBeNull();
    expect(parseWatts("180")).toBe(180);
    expect(parseWatts("0")).toBeNull();
  });
  it("asks for watts when cycling and only for fitting second values", () => {
    expect(cardioFields("Cardio · Cycling")).toEqual({ metric: "speed", watts: true });
    expect(cardioFields("Cardio · Fahrradergometer")).toEqual({ metric: "speed", watts: true });
    expect(cardioFields("Cardio · Laufen / Joggen")).toEqual({ metric: "pace", watts: false });
    expect(cardioFields("Warm-up · Treadmill")).toEqual({ metric: "pace", watts: false });
    expect(cardioFields("Cardio · Jump rope")).toEqual({ metric: null, watts: false });
  });
});
