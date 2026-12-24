import { z } from "zod";
import type { Plan, PlanExercise, PlanCircuit } from "@/lib/db";
import { circuitSchema, stationSchema } from "@/lib/circuits";
import { durationSchema } from "@/lib/exercise-catalog";

export const planDocumentSchema = z.object({
  version: z.literal(1),
  name: z.string().trim().min(1).max(200),
  circuits: z.array(circuitSchema).max(20).optional(),
  exercises: z.array(z.object({
    name: z.string().trim().min(1).max(200),
    sets: z.number().int().min(1).max(100),
    reps: z.number().int().min(1).max(10000),
    weight: z.number().min(0).max(100000),
    superset: z.number().int().min(0).max(100).optional(),
    duration_minutes: durationSchema.optional(),
    circuit: z.number().int().min(0).max(19).optional(),
    work_seconds: stationSchema.shape.work_seconds.optional(),
    rest_seconds: stationSchema.shape.rest_seconds.optional(),
  }).refine((item) => (item.duration_minutes === undefined || item.superset === undefined) && (item.circuit === undefined || (item.superset === undefined && item.work_seconds !== undefined && item.rest_seconds !== undefined)), "Invalid station")).max(100),
}).refine((doc) => doc.exercises.every((ex) => ex.circuit === undefined || !!doc.circuits?.[ex.circuit]), "Missing circuit settings");

export type PlanDocument = z.infer<typeof planDocumentSchema>;
export const MAX_IMPORT_BYTES = 100000;

export function planDocument(plan: Plan, items: PlanExercise[], circuits: PlanCircuit[] = []): PlanDocument {
  const groups = new Map<string, number>();
  for (const item of items) {
    const g = item.superset_group;
    if (g && !groups.has(g) && items.filter((x) => x.superset_group === g).length === 2) groups.set(g, groups.size);
  }
  return planDocumentSchema.parse({
    version: 1,
    name: plan.name,
    ...(circuits.length ? { circuits: circuits.map((circuit) => ({ rounds: circuit.rounds, round_rest_seconds: circuit.round_rest_seconds })) } : {}),
    exercises: items.map((item) => {
      const superset = item.superset_group ? groups.get(item.superset_group) : undefined;
      return {
        name: item.exercises?.name ?? "",
        sets: item.target_sets,
        reps: item.target_reps,
        weight: item.target_weight,
        ...(item.duration_minutes ? { duration_minutes: Number(item.duration_minutes) } : {}),
        ...(item.circuit_id ? { circuit: circuits.findIndex((c) => c.id === item.circuit_id), work_seconds: item.work_seconds, rest_seconds: item.rest_seconds } : {}),
        ...(superset === undefined ? {} : { superset }),
      };
    }),
  });
}

export function parsePlan(text: string): PlanDocument {
  if (new TextEncoder().encode(text).length > MAX_IMPORT_BYTES) throw new Error("Plan must be smaller than 100 KB.");
  try {
    const trimmed = text.trim().replace(/^\uFEFF/, "");
    const json = /^https?:\/\//.test(trimmed) ? new URL(trimmed).hash.slice(6) : trimmed;
    const value: unknown = JSON.parse(/^https?:\/\//.test(trimmed) ? decodeURIComponent(json) : json);
    return planDocumentSchema.parse(value);
  } catch {
    throw new Error("Invalid plan. Use a RepLog JSON export or sharing link with a name and valid sets, reps, and weight.");
  }
}

export function serializePlan(document: PlanDocument): string {
  return JSON.stringify(planDocumentSchema.parse(document), null, 2);
}

export function sharePlanUrl(document: PlanDocument, origin: string): string {
  const url = `${origin}/share#plan=${encodeURIComponent(JSON.stringify(planDocumentSchema.parse(document)))}`;
  if (url.length > 12000) throw new Error("This plan is too large for a sharing link. Export the JSON file instead.");
  return url;
}

export function downloadPlan(document: PlanDocument) {
  const blob = new Blob([serializePlan(document)], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = window.document.createElement("a");
  anchor.href = url;
  anchor.download = `${document.name.replace(/[^a-z0-9_-]/gi, "_").slice(0, 80) || "training-plan"}.json`;
  window.document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}