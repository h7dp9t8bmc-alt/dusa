import { z } from "zod";

export const circuitSchema = z.object({ rounds: z.number().int().min(1).max(50), round_rest_seconds: z.number().int().min(0).max(3600) });
export const stationSchema = z.object({ work_seconds: z.number().int().min(5).max(3600), rest_seconds: z.number().int().min(0).max(3600) });
export type CircuitSettings = z.infer<typeof circuitSchema>;
export type CircuitStation = z.infer<typeof stationSchema>;
export type CircuitPhase = { round: number; station: number; kind: "work" | "rest" | "round_rest"; start: number; end: number };

/** Each station has its own time; round rest replaces the last station's rest. No trailing pause. */
export function circuitTimeline(stations: CircuitStation[], settings: CircuitSettings): CircuitPhase[] {
  circuitSchema.parse(settings);
  stations.forEach((station) => stationSchema.parse(station));
  const phases: CircuitPhase[] = [];
  let start = 0;
  const add = (round: number, station: number, kind: CircuitPhase["kind"], seconds: number) => {
    if (seconds <= 0) return;
    phases.push({ round, station, kind, start, end: start + seconds * 1000 });
    start += seconds * 1000;
  };
  for (let round = 1; round <= settings.rounds; round++) stations.forEach((station, index) => {
    add(round, index, "work", station.work_seconds);
    if (index < stations.length - 1) add(round, index, "rest", station.rest_seconds);
    else if (round < settings.rounds) add(round, index, "round_rest", settings.round_rest_seconds);
  });
  return phases;
}

export function circuitPosition(phases: CircuitPhase[], elapsed: number) {
  const total = phases.at(-1)?.end ?? 0;
  const time = Math.max(0, Math.min(elapsed, total));
  const boundary = phases.findIndex((phase) => time < phase.end);
  const done = boundary < 0;
  const phase = done ? phases.at(-1) : phases[boundary];
  return { total, done, phase, boundary: done ? phases.length : boundary, remaining: done ? 0 : (phase?.end ?? 0) - time };
}

/** Work time actually reached by the clock, excluding pauses and stopped time. */
export function stationElapsed(phases: CircuitPhase[], elapsed: number, round: number, station: number) {
  const phase = phases.find((p) => p.kind === "work" && p.round === round && p.station === station);
  return phase ? Math.max(0, Math.min(elapsed, phase.end) - phase.start) / 1000 : 0;
}
