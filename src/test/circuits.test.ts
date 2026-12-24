import { describe, expect, it } from "vitest";
import { circuitTimeline, circuitPosition, stationElapsed, circuitSchema, stationSchema } from "@/lib/circuits";
import { movePlanBlock, planBlocks } from "@/lib/workout";
import { planDocument, parsePlan, serializePlan, sharePlanUrl } from "@/lib/plan-transfer";

const stations = [{ work_seconds: 30, rest_seconds: 10 }, { work_seconds: 60, rest_seconds: 20 }];
const settings = { rounds: 2, round_rest_seconds: 40 };
const timeline = circuitTimeline(stations, settings);

describe("circuit rules", () => {
  it("uses each exercise's own work time in each round", () => {
    expect(timeline.filter((p) => p.kind === "work").map((p) => [p.round, p.station, (p.end - p.start) / 1000])).toEqual([[1, 0, 30], [1, 1, 60], [2, 0, 30], [2, 1, 60]]);
  });
  it("uses station pauses between exercises and replaces the last pause with round rest", () => {
    expect(timeline.map((p) => [p.kind, p.end / 1000])).toEqual([["work", 30], ["rest", 40], ["work", 100], ["round_rest", 140], ["work", 170], ["rest", 180], ["work", 240]]);
  });
  it("finishes after the last work without an extra pause", () => {
    expect(circuitPosition(timeline, 240000)).toMatchObject({ done: true, remaining: 0, total: 240000, boundary: 7 });
    expect(timeline.at(-1)?.kind).toBe("work");
  });
  it("advances station and round exactly at the boundaries", () => {
    expect(circuitPosition(timeline, 29999)).toMatchObject({ remaining: 1, phase: { round: 1, station: 0, kind: "work" } });
    expect(circuitPosition(timeline, 30000).phase?.kind).toBe("rest");
    expect(circuitPosition(timeline, 40000).phase).toMatchObject({ station: 1, kind: "work" });
    expect(circuitPosition(timeline, 140000).phase).toMatchObject({ round: 2, station: 0, kind: "work" });
  });
  it("measures only actual work reached by the clock and excludes pauses", () => {
    expect(stationElapsed(timeline, 20000, 1, 0)).toBe(20);
    expect(stationElapsed(timeline, 35000, 1, 0)).toBe(30);
    expect(stationElapsed(timeline, 55000, 1, 1)).toBe(15);
    expect(stationElapsed(timeline, 55000, 2, 0)).toBe(0);
    expect(stationElapsed(timeline, 300000, 2, 1)).toBe(60);
  });
  it("supports a single station and zero pauses", () => {
    expect(circuitTimeline([{ work_seconds: 30, rest_seconds: 0 }], { rounds: 3, round_rest_seconds: 0 }).map((p) => p.end)).toEqual([30000, 60000, 90000]);
  });
  it("validates round counts and independent station times", () => {
    expect(circuitSchema.safeParse({ rounds: 0, round_rest_seconds: 30 }).success).toBe(false);
    expect(circuitSchema.safeParse({ rounds: 2.5, round_rest_seconds: 0 }).success).toBe(false);
    expect(stationSchema.safeParse({ work_seconds: 4, rest_seconds: 0 }).success).toBe(false);
    expect(stationSchema.safeParse({ work_seconds: 60, rest_seconds: -1 }).success).toBe(false);
    expect(stationSchema.safeParse({ work_seconds: 3600, rest_seconds: 0 }).success).toBe(true);
  });
  const items = [
    { id: "normal", position: 0, superset_group: null, circuit_id: null },
    { id: "station-a", position: 1, superset_group: null, circuit_id: "circuit" },
    { id: "station-b", position: 2, superset_group: null, circuit_id: "circuit" },
    { id: "last", position: 3, superset_group: null, circuit_id: null },
  ];
  it("supports circuit-only plans and circuits alongside normal exercises", () => {
    expect(planBlocks(items).map((b) => b.kind)).toEqual(["single", "circuit", "single"]);
    expect(planBlocks(items.slice(1, 3))).toMatchObject([{ kind: "circuit", group: "circuit", items: [{ id: "station-a" }, { id: "station-b" }] }]);
  });
  it("moves all circuit stations together with contiguous positions", () => {
    const moved = movePlanBlock(items, 1, 1);
    expect(moved.map((i) => i.id)).toEqual(["normal", "last", "station-a", "station-b"]);
    expect(moved.map((i) => i.position)).toEqual([0, 1, 2, 3]);
    expect(items.map((i) => i.id)).toEqual(["normal", "station-a", "station-b", "last"]);
  });
  it("preserves rounds and distinct station times in exports without private IDs", () => {
    const doc = planDocument({ id: "p", name: "Circuit", color: "lime", created_at: "2026-12-22" }, stations.map((station, i) => ({ id: `i${i}`, plan_id: "p", exercise_id: `e${i}`, exercises: { name: `Exercise ${i}` }, position: i, target_sets: 3, target_reps: 10, target_weight: 20, superset_group: null, circuit_id: "private-circuit", ...station })), [{ id: "private-circuit", plan_id: "p", ...settings }]);
    expect(doc.circuits).toEqual([settings]);
    expect(doc.exercises.map((ex) => [ex.circuit, ex.work_seconds, ex.rest_seconds])).toEqual([[0, 30, 10], [0, 60, 20]]);
    expect(serializePlan(doc)).not.toContain("private-circuit");
    expect(parsePlan(serializePlan(doc))).toEqual(doc);
    expect(parsePlan(sharePlanUrl(doc, "https://dusa.lovable.app"))).toEqual(doc);
  });
  it("rejects missing circuit settings and a station combined with a superset", () => {
    const ex = { name: "Squat", sets: 3, reps: 10, weight: 0, circuit: 0, work_seconds: 45, rest_seconds: 15 };
    expect(() => parsePlan(JSON.stringify({ version: 1, name: "Plan", exercises: [ex] }))).toThrow();
    expect(() => parsePlan(JSON.stringify({ version: 1, name: "Plan", circuits: [settings], exercises: [{ ...ex, superset: 0 }] }))).toThrow();
  });
});
