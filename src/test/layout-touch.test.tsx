import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultLayout } from "@/lib/preferences";
import { LayoutEditor } from "@/components/app/LayoutEditor";

const { update } = vi.hoisted(() => ({ update: vi.fn(async (patch: unknown) => { void patch; return true; }) }));
vi.mock("@/components/app/PreferencesProvider", () => ({ usePreferences: () => ({ preferences: { home_layout: defaultLayout }, saving: false, t: (text: string) => text, update }) }));

class TestPointerEvent extends MouseEvent {
  pointerType: string;
  pointerId: number;
  constructor(type: string, init: PointerEventInit = {}) {
    super(type, init); this.pointerType = init.pointerType ?? "touch"; this.pointerId = init.pointerId ?? 1;
  }
}
let hit: Element | null;
beforeEach(() => {
  vi.useFakeTimers(); update.mockClear(); hit = null;
  vi.stubGlobal("PointerEvent", TestPointerEvent);
  Object.defineProperty(HTMLElement.prototype, "setPointerCapture", { configurable: true, value: () => {} });
  Object.defineProperty(document, "elementFromPoint", { configurable: true, value: () => hit });
  vi.spyOn(window, "scrollBy").mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
function open() {
  render(<LayoutEditor onClose={() => {}} renderWidget={(w) => <span>{w.id}</span>} />);
  return screen.getByRole("button", { name: "Hold and drag: Health data" });
}
describe("Touch tile holding", () => {
  it("requires holding the surface and then drops at the selected tile", async () => {
    const surface = open();
    fireEvent.pointerDown(surface, { pointerType: "touch", button: 0, clientX: 100, clientY: 300 });
    act(() => vi.advanceTimersByTime(299));
    expect(screen.getByRole("button", { name: "Save" })).not.toBeDisabled();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    hit = screen.getByTestId("widget-plans");
    fireEvent.pointerMove(surface, { clientX: 100, clientY: 200 });
    fireEvent.pointerUp(surface);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(update.mock.calls[0]?.[0]).toEqual({ home_layout: [defaultLayout[0], defaultLayout[1], defaultLayout[5], defaultLayout[2], defaultLayout[3], defaultLayout[4], ...defaultLayout.slice(6)] });
  });
  it("a swipe before holding scrolls instead of reordering", async () => {
    const surface = open();
    fireEvent.pointerDown(surface, { pointerType: "touch", button: 0, clientX: 100, clientY: 300 });
    fireEvent.pointerMove(surface, { clientX: 100, clientY: 240 });
    hit = screen.getByTestId("widget-plans");
    act(() => vi.advanceTimersByTime(400));
    expect(window.scrollBy).toHaveBeenCalledWith(0, 60);
    fireEvent.pointerUp(surface);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(update.mock.calls[0]?.[0]).toEqual({ home_layout: defaultLayout });
  });
  it("a cancelled touch does not commit a new position", async () => {
    const surface = open();
    fireEvent.pointerDown(surface, { pointerType: "touch", button: 0, clientX: 100, clientY: 300 });
    act(() => vi.advanceTimersByTime(300));
    hit = screen.getByTestId("widget-plans");
    fireEvent.pointerMove(surface, { clientX: 100, clientY: 200 });
    fireEvent.pointerCancel(surface);
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save" })));
    expect(update.mock.calls[0]?.[0]).toEqual({ home_layout: defaultLayout });
  });
});