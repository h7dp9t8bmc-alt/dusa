import { describe, expect, it } from "vitest";
import { cardioProgress, formatStopwatch, loggedCardioMetrics, stopwatchMinutes, cardioAverage, cardioFields, cardioZones, parseDistance, parseHeartRate, parseWatts } from "@/lib/cardio";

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
  it("turns the stopwatch into a readable time and into minutes for the duration", () => {
    expect(formatStopwatch(0)).toBe("0:00");
    expect(formatStopwatch(65_900)).toBe("1:05");
    expect(formatStopwatch(3_725_000)).toBe("1:02:05");
    expect(stopwatchMinutes(30 * 60_000)).toBe(30);
    expect(stopwatchMinutes(12 * 60_000 + 30_000)).toBe(12.5);
    expect(stopwatchMinutes(1000)).toBe(0.1);
    expect(stopwatchMinutes(11 * 3_600_000)).toBe(600);
  });
  it("shows cardio progress per session and offers only logged values", () => {
    const row = { training_id: "t", exercise_id: "run", avg_heart_rate: null, avg_watts: null };
    const points = cardioProgress([
      { ...row, completed_at: "2026-03-10T10:00:00Z", duration_minutes: "30", distance_km: "6", avg_heart_rate: 150 },
      { ...row, completed_at: "2026-03-03T10:00:00Z", duration_minutes: 30, distance_km: 5 },
      { ...row, exercise_id: "bike", completed_at: "2026-03-04T10:00:00Z", duration_minutes: 40, distance_km: null },
    ], "run");
    expect(points.map((p) => [p.minutes, p.km, p.kmh, p.bpm, p.watts])).toEqual([[30, 5, 10, null, null], [30, 6, 12, 150, null]]);
    expect(loggedCardioMetrics(points).map((m) => m.id)).toEqual(["minutes", "km", "kmh", "bpm"]);
    expect(loggedCardioMetrics(cardioProgress([{ ...row, exercise_id: "bike", completed_at: "2026-03-04T10:00:00Z", duration_minutes: 40, distance_km: null }], "bike")).map((m) => m.id)).toEqual(["minutes"]);
  });
});
