import { z } from "zod";
import { cardioEntry } from "@/lib/exercise-catalog";

// Optional cardio values: only the time is required, everything here may stay empty.
export const cardioZones = [
  { id: "ga1", label: "GA1", name: "Base endurance 1", hint: "Easy pace – you can still talk comfortably." },
  { id: "ga2", label: "GA2", name: "Base endurance 2", hint: "Brisk pace – you can only talk in short sentences." },
  { id: "interval", label: "Intervals", name: "Interval training", hint: "Hard efforts alternating with easy recovery." },
  { id: "hiit", label: "HIIT", name: "High-intensity interval training", hint: "Very short, near-maximal efforts with brief rests." },
] as const;
export type CardioZone = (typeof cardioZones)[number]["id"];
export const cardioZone = (id: string | null | undefined) => cardioZones.find((zone) => zone.id === id);

const pace = ["Treadmill", "Running / jogging", "Trail running", "Sprint intervals", "Walking", "Nordic walking", "Hiking", "Snowshoe hiking"];
const speed = ["Stationary bike", "Recumbent bike", "Indoor cycling bike", "Air bike", "Elliptical trainer", "Rowing machine", "Ski ergometer", "Cycling", "Mountain biking",
  "Swimming", "Open-water swimming", "Outdoor rowing", "Kayaking / canoeing", "Stand-up paddling", "Inline skating", "Ice skating", "Cross-country skiing"];
const power = ["Stationary bike", "Recumbent bike", "Indoor cycling bike", "Air bike", "Rowing machine", "Ski ergometer", "Arm ergometer", "Cycling", "Mountain biking"];

/** Which second value fits an activity: a distance (shown as pace or speed) and, on bikes and ergometers, watts. */
export function cardioFields(name: string): { metric: "pace" | "speed" | null; watts: boolean } {
  const base = (cardioEntry(name)?.name ?? name).split(" · ").slice(1).join(" · ");
  return { metric: pace.includes(base) ? "pace" : speed.includes(base) ? "speed" : null, watts: power.includes(base) };
}

/** Empty input is allowed (undefined); an invalid entry returns null. */
function optional(value: string, schema: z.ZodNumber): number | undefined | null {
  const text = value.trim();
  if (!text) return undefined;
  const parsed = schema.safeParse(Number(text.replace(",", ".")));
  return parsed.success ? parsed.data : null;
}
export function parseDistance(value: string) {
  const km = optional(value, z.number().positive().max(1000));
  return typeof km === "number" ? Math.round(km * 100) / 100 || null : km;
}
export const parseHeartRate = (value: string) => optional(value, z.number().int().min(30).max(250));
export const parseWatts = (value: string) => optional(value, z.number().int().min(1).max(2500));

/** Average speed (km/h, one decimal) and pace (min:sec per km) from time and distance. */
export function cardioAverage(minutes: number, km: number): { kmh: number; pace: string } | null {
  if (!(minutes > 0) || !(km > 0)) return null;
  const seconds = Math.round((minutes * 60) / km);
  return { kmh: Math.round((km / (minutes / 60)) * 10) / 10, pace: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` };
}

/** Stopwatch reading as m:ss (h:mm:ss from one hour). */
export function formatStopwatch(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`;
}
/** Stopped time as minutes for the duration field: one decimal, at least 0.1 and at most 600. */
export const stopwatchMinutes = (ms: number) => Math.min(600, Math.max(0.1, Math.round(ms / 6000) / 10));

export type CardioLog = { training_id: string; exercise_id: string; completed_at: string; duration_minutes: number | string | null;
  distance_km: number | string | null; avg_heart_rate: number | null; avg_watts: number | null };
export const cardioMetrics = [
  { id: "minutes", label: "Time (min)" }, { id: "km", label: "Distance (km)" }, { id: "kmh", label: "Speed (km/h)" },
  { id: "bpm", label: "Heart rate (bpm)" }, { id: "watts", label: "Power (watts)" },
] as const;
export type CardioMetric = (typeof cardioMetrics)[number]["id"];
export type CardioPoint = { date: string } & Record<CardioMetric, number | null>;
/** One point per logged cardio session of an exercise, oldest first; values never entered stay null. */
export function cardioProgress(rows: readonly CardioLog[], exerciseId: string): CardioPoint[] {
  return rows.filter((row) => row.exercise_id === exerciseId && row.duration_minutes !== null)
    .sort((a, b) => a.completed_at.localeCompare(b.completed_at))
    .map((row) => {
      const minutes = Number(row.duration_minutes), km = row.distance_km === null ? null : Number(row.distance_km);
      const at = new Date(row.completed_at);
      return { date: `${at.getDate()}.${at.getMonth() + 1}.`, minutes, km, kmh: km ? cardioAverage(minutes, km)?.kmh ?? null : null, bpm: row.avg_heart_rate, watts: row.avg_watts };
    });
}
/** Only the values the user actually logged are offered in the statistics. */
export const loggedCardioMetrics = (points: readonly CardioPoint[]) => cardioMetrics.filter((metric) => points.some((point) => point[metric.id] !== null));
