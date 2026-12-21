import { z } from "zod";

export const WEIGHT_MIN = 20;
export const WEIGHT_MAX = 400;
export const HEALTH_TEXT_MAX = 2000;

export const healthSchema = z.object({
  weight_kg: z.number().min(WEIGHT_MIN).max(WEIGHT_MAX).nullable(),
  diagnoses: z.string().trim().max(HEALTH_TEXT_MAX),
  complaints: z.string().trim().max(HEALTH_TEXT_MAX),
});
export type Health = z.infer<typeof healthSchema>;
export const emptyHealth: Health = { weight_kg: null, diagnoses: "", complaints: "" };

/** Turns the form fields into a health entry; null when a value is not allowed. An empty weight stays empty. */
export function parseHealthForm(input: { weight: string; diagnoses: string; complaints: string }): Health | null {
  const raw = input.weight.trim().replace(",", ".");
  const weight = raw === "" ? null : Number(raw);
  if (weight !== null && !Number.isFinite(weight)) return null;
  const result = healthSchema.safeParse({
    weight_kg: weight === null ? null : Math.round(weight * 10) / 10,
    diagnoses: input.diagnoses,
    complaints: input.complaints,
  });
  return result.success ? result.data : null;
}
