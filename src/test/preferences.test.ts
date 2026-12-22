import { describe, expect, it } from "vitest";
import { defaultLayout as fullLayout, moveWidget, normalizePreferences, placeWidget, resizedWidget } from "@/lib/preferences";
import { translate } from "@/lib/translations";
const defaultLayout = fullLayout.filter((w) => w.id !== "timerBar");
describe("Personal settings", () => {
  it("places a dragged tile at the target while keeping its settings", () => {
    const moved = placeWidget(defaultLayout, "health", "plans");
    expect(moved.map((w) => w.id)).toEqual(["start", "calendar", "health", "plans", "stats", "calculator"]);
    expect(moved[2]).toEqual(defaultLayout[5]);
    expect(placeWidget(defaultLayout, "plans", "health").map((w) => w.id)).toEqual(["start", "calendar", "stats", "calculator", "health", "plans"]);
    expect(placeWidget(defaultLayout, "start", "start")).toBe(defaultLayout);
  });
  it("resizes tiles to half width, full width or a taller tile", () => {
    expect(resizedWidget("wide", -80, 0)).toBe("small");
    expect(resizedWidget("small", 80, 0)).toBe("wide");
    expect(resizedWidget("wide", 0, 80)).toBe("large");
    expect(resizedWidget("large", 0, -80)).toBe("wide");
    expect(resizedWidget("small", 10, 10)).toBe("small");
  });
  it("keeps every widget once, including hidden widgets", () => {
    const p = normalizePreferences({ language: "de", accent: "blue", home_layout: [
      { id: "stats", size: "large", visible: false }, { id: "stats", size: "small", visible: true },
    ] });
    expect(p.home_layout.map((w) => w.id)).toEqual(["stats", "start", "calendar", "plans", "calculator", "health", "timerBar"]);
    expect(p.home_layout[0]).toEqual({ id: "stats", size: "large", visible: false });
    expect(p.language).toBe("de"); expect(p.accent).toBe("blue");
  });
  it("keeps a saved layout when it still contains a retired tile", () => {
    const p = normalizePreferences({ home_layout: [{ id: "cycles", size: "wide", visible: true }, { id: "health", size: "small", visible: false }] });
    expect(p.home_layout[0]).toEqual({ id: "health", size: "small", visible: false });
    expect(p.home_layout.map((w) => w.id)).toEqual(["health", "timerBar", "start", "calendar", "plans", "stats", "calculator"]);
  });
  it("puts the calendar right below Start training in a layout saved before it existed", () => {
    const p = normalizePreferences({ home_layout: ["start", "plans", "stats", "calculator", "health"].map((id) => ({ id, size: "small", visible: true })) });
    expect(p.home_layout.map((w) => w.id)).toEqual(["start", "calendar", "plans", "stats", "calculator", "health", "timerBar"]);
  });
  it("adds only the timer bar after health without replacing existing layout choices", () => {
    const p = normalizePreferences({ home_layout: [{ id: "health", size: "wide", visible: true }, { id: "stats", size: "small", visible: false }] });
    expect(p.home_layout.slice(0, 3).map((w) => w.id)).toEqual(["health", "timerBar", "stats"]);
    expect(p.home_layout[1]?.size).toBe("wide");
    expect(p.home_layout[2]?.visible).toBe(false);
  });
  it("drops the retired stopwatch tile even from a saved layout", () => {
    const p = normalizePreferences({ home_layout: [{ id: "health", size: "wide", visible: true }, { id: "timer", size: "small", visible: true }, { id: "timerBar", size: "wide", visible: true }] });
    expect(p.home_layout.map((w) => w.id)).not.toContain("timer");
    expect(p.home_layout.slice(0, 2).map((w) => w.id)).toEqual(["health", "timerBar"]);
  });
  it("moves a widget without changing its size or visibility", () => {
    const all = moveWidget(defaultLayout, "calendar", -1);
    expect(all.map((w) => w.id)).toEqual(["calendar", "start", "plans", "stats", "calculator", "health"]);
    expect(all[0]).toEqual(defaultLayout[1]);
    expect(moveWidget(defaultLayout, "start", -1)).toBe(defaultLayout);
  });
  it("offers eight accent colors and falls back to lime", () => {
    for (const accent of ["lime", "blue", "violet", "orange", "red", "pink", "teal", "yellow"]) expect(normalizePreferences({ accent }).accent).toBe(accent);
    expect(normalizePreferences({ accent: "brown" }).accent).toBe("lime");
  });
  it("offers German and English labels", () => {
    expect(translate("de", "Start training")).toBe("Training starten");
    expect(translate("en", "Start training")).toBe("Start training");
  });
});
