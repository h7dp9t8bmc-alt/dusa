import { z } from "zod";

export const widgetIds = ["start", "calendar", "plans", "stats", "calculator", "health", "timerBar", "timer"] as const;
export type WidgetId = typeof widgetIds[number];
export const widgetNames: Record<WidgetId, string> = { start: "Start training", plans: "Plan training", stats: "Statistics", calculator: "1RM calculator", health: "Health data", calendar: "Calendar", timerBar: "Stopwatch/Timer", timer: "Stopwatch" };
export const accents = ["lime", "blue", "violet", "orange", "red", "pink", "teal", "yellow"] as const;
export const preferencesSchema = z.object({
  language: z.enum(["en", "de"]).catch("en"),
  accent: z.enum(accents).catch("lime"),
  home_layout: z.array(z.object({ id: z.enum(widgetIds), size: z.enum(["small", "wide", "large"]), visible: z.boolean() })).catch([]),
});
export type Preferences = z.infer<typeof preferencesSchema>;
export type Widget = Preferences["home_layout"][number];
export const defaultLayout: Widget[] = [
  { id: "start", size: "large", visible: true }, { id: "calendar", size: "wide", visible: true }, { id: "plans", size: "small", visible: true },
  { id: "stats", size: "small", visible: true }, { id: "calculator", size: "wide", visible: true },
  { id: "health", size: "wide", visible: true },
  { id: "timerBar", size: "wide", visible: true }, { id: "timer", size: "small", visible: true },
];
const placeAfter: Partial<Record<WidgetId, WidgetId>> = { calendar: "start", timerBar: "health", timer: "timerBar" };
export function normalizePreferences(value: unknown): Preferences {
  // Drop tiles that no longer exist first, so a saved layout with a retired tile keeps the rest.
  const raw = (value ?? {}) as Record<string, unknown>;
  const known = (w: unknown) => (widgetIds as readonly unknown[]).includes((w as { id?: unknown } | null)?.id);
  const p = preferencesSchema.parse(Array.isArray(raw["home_layout"]) ? { ...raw, home_layout: raw["home_layout"].filter(known) } : raw);
  const seen = new Set<WidgetId>();
  p.home_layout = p.home_layout.filter((w) => { if (seen.has(w.id)) return false; seen.add(w.id); return true; });
  // A tile the saved layout does not know yet goes to the end, except one with a fixed neighbour:
  // the calendar belongs right below Start training when that tile was saved.
  for (const w of defaultLayout) {
    if (seen.has(w.id)) continue;
    const anchor = placeAfter[w.id];
    const at = anchor && seen.has(anchor) ? p.home_layout.findIndex((x) => x.id === anchor) + 1 : p.home_layout.length;
    p.home_layout.splice(at, 0, { ...w });
    seen.add(w.id);
  }
  return p;
}
export function moveWidget(layout: Widget[], id: WidgetId, direction: -1 | 1): Widget[] {
  const index = layout.findIndex((w) => w.id === id), to = index + direction;
  const a = layout[index], b = layout[to];
  if (!a || !b) return layout;
  const copy = [...layout]; copy[index] = b; copy[to] = a; return copy;
}
export function placeWidget(layout: Widget[], id: WidgetId, target: WidgetId): Widget[] {
  const source = layout.find((w) => w.id === id), index = layout.findIndex((w) => w.id === target);
  if (!source || index < 0 || id === target) return layout;
  const copy = layout.filter((w) => w.id !== id);
  copy.splice(index, 0, source);
  return copy;
}
export function resizedWidget(size: Widget["size"], dx: number, dy: number): Widget["size"] {
  if (dx < -45) return "small";
  if (dy > 45) return "large";
  if (dy < -45) return "wide";
  if (dx > 45 && size === "small") return "wide";
  return size;
}
