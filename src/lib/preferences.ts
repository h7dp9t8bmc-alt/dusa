import { z } from "zod";

export const widgetIds = ["start", "plans", "stats", "calculator", "health"] as const;
export type WidgetId = typeof widgetIds[number];
export const widgetNames: Record<WidgetId, string> = { start: "Start training", plans: "Plan training", stats: "Statistics", calculator: "1RM calculator", health: "Health data" };
export const preferencesSchema = z.object({
  language: z.enum(["en", "de"]).catch("en"),
  accent: z.enum(["lime", "blue", "violet", "orange"]).catch("lime"),
  home_layout: z.array(z.object({ id: z.enum(widgetIds), size: z.enum(["small", "wide", "large"]), visible: z.boolean() })).catch([]),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export type Widget = Preferences["home_layout"][number];
export const defaultLayout: Widget[] = [
  { id: "start", size: "large", visible: true }, { id: "plans", size: "small", visible: true },
  { id: "stats", size: "small", visible: true }, { id: "calculator", size: "wide", visible: true },
  { id: "health", size: "wide", visible: true },
];
export function normalizePreferences(value: unknown): Preferences {
  // Drop tiles that no longer exist first, so a saved layout with a retired tile keeps the rest.
  const raw = (value ?? {}) as Record<string, unknown>;
  const known = (w: unknown) => (widgetIds as readonly unknown[]).includes((w as { id?: unknown } | null)?.id);
  const p = preferencesSchema.parse(Array.isArray(raw["home_layout"]) ? { ...raw, home_layout: raw["home_layout"].filter(known) } : raw);
  const seen = new Set<WidgetId>();
  p.home_layout = p.home_layout.filter((w) => { if (seen.has(w.id)) return false; seen.add(w.id); return true; });
  for (const w of defaultLayout) if (!seen.has(w.id)) p.home_layout.push({ ...w });
  return p;
}
export function moveWidget(layout: Widget[], id: WidgetId, direction: -1 | 1): Widget[] {
  const index = layout.findIndex((w) => w.id === id), to = index + direction;
  const a = layout[index], b = layout[to];
  if (!a || !b) return layout;
  const copy = [...layout]; copy[index] = b; copy[to] = a; return copy;
}
