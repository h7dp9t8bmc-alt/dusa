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
