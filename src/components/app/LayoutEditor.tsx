import { useEffect, useRef, useState, type ReactNode, type PointerEvent } from "react";
import { ArrowDown, ArrowUp, GripVertical, Maximize2, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { defaultLayout, moveWidget, placeWidget, resizedWidget, widgetIds, widgetNames, type Widget, type WidgetId } from "@/lib/preferences";
import { usePreferences } from "./PreferencesProvider";
import { toast } from "sonner";

export function LayoutEditor({ onClose, renderWidget }: { onClose: () => void; renderWidget: (widget: Widget) => ReactNode }) {
  const { preferences, update, saving, t } = usePreferences();
  const [layout, setLayout] = useState<Widget[]>(preferences.home_layout);
  const [dragged, setDragged] = useState<WidgetId | null>(null);
  const [target, setTarget] = useState<WidgetId | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frame = useRef<number | null>(null);
  const gesture = useRef<{ id: WidgetId; kind: "move" | "resize"; x: number; y: number; lastX: number; lastY: number; scroll: number; size: Widget["size"]; target: WidgetId | null; active: boolean; scrolling: boolean } | null>(null);
  useEffect(() => () => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (frame.current !== null) cancelAnimationFrame(frame.current);
  }, []);
  const change = (id: WidgetId, patch: Partial<Widget>) => setLayout((all) => all.map((w) => w.id === id ? { ...w, ...patch } : w));
  function track() {
    const g = gesture.current;
    if (!g || !g.active || g.kind !== "move") return;
    setOffset({ x: g.lastX - g.x, y: g.lastY - g.y + window.scrollY - g.scroll });
    const hit = document.elementFromPoint(g.lastX, g.lastY)?.closest<HTMLElement>("[data-edit-widget]")?.dataset["editWidget"];
    g.target = widgetIds.find((id) => id === hit && id !== g.id) ?? null;
    setTarget(g.target);
  }
  function scrollFrame() {
    const g = gesture.current;
    if (!g || !g.active || g.kind !== "move") { frame.current = null; return; }
    const edge = 85;
    const dy = g.lastY > window.innerHeight - edge ? Math.min(14, (g.lastY - window.innerHeight + edge) / 5) : g.lastY < edge ? -Math.min(14, (edge - g.lastY) / 5) : 0;
    if (dy) { window.scrollBy(0, dy); track(); }
    frame.current = requestAnimationFrame(scrollFrame);
  }
  function activate() {
    const g = gesture.current;
    if (!g || g.scrolling) return;
    g.active = true;
    if (g.kind === "move") { setDragged(g.id); track(); frame.current = requestAnimationFrame(scrollFrame); }
  }
  function begin(e: PointerEvent<HTMLElement>, w: Widget, kind: "move" | "resize", hold = false) {
    if (saving || e.button !== 0 || gesture.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { id: w.id, kind, x: e.clientX, y: e.clientY, lastX: e.clientX, lastY: e.clientY, scroll: window.scrollY, size: w.size, target: null, active: false, scrolling: false };
    if (hold && e.pointerType === "touch") holdTimer.current = setTimeout(activate, 300);
    else activate();
  }
  function move(e: PointerEvent<HTMLElement>) {
    const g = gesture.current;
    if (!g) return;
    e.preventDefault();
    const previousY = g.lastY;
    g.lastX = e.clientX; g.lastY = e.clientY;
    if (!g.active) {
      if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 10) {
        if (holdTimer.current) clearTimeout(holdTimer.current);
        g.scrolling = true;
      }
      if (g.scrolling) window.scrollBy(0, previousY - e.clientY);
      return;
    }
    if (g.kind === "resize") { change(g.id, { size: resizedWidget(g.size, e.clientX - g.x, e.clientY - g.y) }); return; }
    track();
  }
  function end(cancelled = false) {
    if (holdTimer.current) { clearTimeout(holdTimer.current); holdTimer.current = null; }
    if (frame.current !== null) { cancelAnimationFrame(frame.current); frame.current = null; }
    const g = gesture.current;
    if (g && g.active && !cancelled && g.kind === "move" && g.target) setLayout((all) => placeWidget(all, g.id, g.target!));
    if (g && cancelled && g.kind === "resize") change(g.id, { size: g.size });
    gesture.current = null; setDragged(null); setTarget(null); setOffset({ x: 0, y: 0 });
  }
  const visible = layout.filter((w) => w.visible && widgetIds.includes(w.id));
  return <>
    <section aria-label={t("Customize home")} className="sticky top-0 z-20 mb-5 rounded-2xl border border-primary/40 bg-background/95 p-3 shadow-lg backdrop-blur">
      <h2 className="font-display text-2xl font-bold uppercase">{t("Customize home")}</h2>
      <p className="my-2 text-sm text-muted-foreground">{t("Hold a tile briefly, then drag it with your finger. Or drag the grip. Use the corner to resize.")}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={saving || dragged !== null} onClick={async () => { if (await update({ home_layout: layout })) { toast.success(t("Home layout saved")); onClose(); } }}>{t(saving ? "Saving…" : "Save")}</Button>
        <Button disabled={saving} variant="secondary" onClick={() => { end(true); onClose(); }}>{t("Cancel")}</Button>
        <Button disabled={saving} variant="ghost" size="icon" aria-label={t("Reset layout")} onClick={() => { end(true); setLayout(defaultLayout.map((w) => ({ ...w }))); }}><RotateCcw /></Button>
      </div>
    </section>
    <div className="grid grid-cols-2 gap-4" role="region" aria-label={t("Home widgets")}>
      {visible.map((w, index) => <div key={w.id} data-edit-widget={w.id} data-widget={w.id} data-testid={`widget-${w.id}`}
        className={`relative min-w-0 rounded-3xl ${w.size === "small" ? "col-span-1" : "col-span-2"} ${dragged === w.id ? "ring-2 ring-primary/40 bg-primary/10" : ""}`}>
        <section aria-label={t(widgetNames[w.id])} data-dragging={dragged === w.id ? "true" : "false"}
          onKeyDownCapture={(e) => { if (e.key === "Escape") { e.preventDefault(); end(true); } }}
          style={dragged === w.id ? { transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(1.02)`, pointerEvents: "none", zIndex: 40, position: "relative" } : undefined}
          className={`min-w-0 rounded-3xl border-2 border-dashed transition-[box-shadow] motion-reduce:transition-none ${target === w.id ? "border-primary ring-4 ring-primary/30" : "border-primary/50"} ${dragged === w.id ? "border-solid bg-background shadow-2xl ring-2 ring-primary" : ""}`}>
        <fieldset disabled={saving} className="flex min-w-0 flex-wrap items-center gap-1 rounded-t-3xl bg-secondary p-2">
          <button className="flex h-10 w-10 touch-none items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50" aria-label={`${t("Drag tile")}: ${t(widgetNames[w.id])}`}
            onPointerDown={(e) => begin(e, w, "move")} onPointerMove={move} onPointerUp={() => end()} onPointerCancel={() => end(true)} onLostPointerCapture={() => end(true)}
            onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); setLayout((all) => moveWidget(all, w.id, e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1)); } }}><GripVertical className="h-5 w-5" /></button>
          <Button size="icon" variant="ghost" aria-label={`${t("Move up")}: ${t(widgetNames[w.id])}`} disabled={index === 0 || saving} onClick={() => setLayout((all) => placeWidget(all, w.id, visible[index - 1]!.id))}><ArrowUp className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={`${t("Move down")}: ${t(widgetNames[w.id])}`} disabled={index === visible.length - 1 || saving} onClick={() => setLayout((all) => placeWidget(all, w.id, visible[index + 1]!.id))}><ArrowDown className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="ml-auto" aria-label={`${t("Hide")}: ${t(widgetNames[w.id])}`} onClick={() => change(w.id, { visible: false })}><X className="h-4 w-4" /></Button>
        </fieldset>
        <div className="relative">
          <div inert className="pointer-events-none select-none overflow-hidden rounded-3xl">{renderWidget(w)}</div>
          <button disabled={saving} aria-label={`${t("Hold and drag")}: ${t(widgetNames[w.id])}`} className="absolute inset-0 w-full touch-none select-none rounded-3xl cursor-grab active:cursor-grabbing"
            onContextMenu={(e) => e.preventDefault()} onPointerDown={(e) => begin(e, w, "move", true)} onPointerMove={move} onPointerUp={() => end()} onPointerCancel={() => end(true)} onLostPointerCapture={() => end(true)} />
        </div>
        <fieldset disabled={saving} className="flex flex-wrap items-center gap-1 p-2 pr-11">
          {(["small", "wide", "large"] as const).map((size) => <button key={size} className={`min-h-9 rounded-lg px-2 text-xs font-semibold ${w.size === size ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`} aria-pressed={w.size === size} aria-label={`${t(size.charAt(0).toUpperCase() + size.slice(1))}: ${t(widgetNames[w.id])}`} onClick={() => change(w.id, { size })}>{t(size.charAt(0).toUpperCase() + size.slice(1))}</button>)}
        </fieldset>
        <button disabled={saving} aria-label={`${t("Resize tile")}: ${t(widgetNames[w.id])}`} className="absolute bottom-1 right-1 flex h-10 w-10 touch-none items-center justify-center rounded-xl bg-primary text-primary-foreground"
          onPointerDown={(e) => begin(e, w, "resize")} onPointerMove={move} onPointerUp={() => end()} onPointerCancel={() => end(true)} onLostPointerCapture={() => end(true)}
          onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); change(w.id, { size: resizedWidget(w.size, e.key === "ArrowLeft" ? -80 : e.key === "ArrowRight" ? 80 : 0, e.key === "ArrowUp" ? -80 : e.key === "ArrowDown" ? 80 : 0) }); } }}><Maximize2 className="h-4 w-4" /></button>
        </section>
      </div>)}
    </div>
    {layout.some((w) => !w.visible) ? <section className="mt-5 rounded-2xl border border-border p-3"><h3 className="mb-3 font-semibold">{t("Hidden tiles")}</h3><div className="flex flex-wrap gap-2">{layout.filter((w) => !w.visible).map((w) => <Button key={w.id} disabled={saving} variant="secondary" onClick={() => change(w.id, { visible: true })}>{t("Show")}: {t(widgetNames[w.id])}</Button>)}</div></section> : null}
  </>;
}
