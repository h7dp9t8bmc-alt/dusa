import { useRef, useState, type ReactNode, type PointerEvent } from "react";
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
  const gesture = useRef<{ id: WidgetId; kind: "move" | "resize"; x: number; y: number; size: Widget["size"]; target: WidgetId | null } | null>(null);
  const change = (id: WidgetId, patch: Partial<Widget>) => setLayout((all) => all.map((w) => w.id === id ? { ...w, ...patch } : w));
  function begin(e: PointerEvent<HTMLButtonElement>, w: Widget, kind: "move" | "resize") {
    if (saving || e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    gesture.current = { id: w.id, kind, x: e.clientX, y: e.clientY, size: w.size, target: null };
    if (kind === "move") setDragged(w.id);
  }
  function move(e: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g) return;
    if (g.kind === "resize") { change(g.id, { size: resizedWidget(g.size, e.clientX - g.x, e.clientY - g.y) }); return; }
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-edit-widget]")?.dataset["editWidget"];
    g.target = widgetIds.find((id) => id === hit && id !== g.id) ?? null;
    setTarget(g.target);
    if (e.clientY > window.innerHeight - 60) window.scrollBy(0, 12);
    else if (e.clientY < 70) window.scrollBy(0, -12);
  }
  function end(cancelled = false) {
    const g = gesture.current;
    if (g && !cancelled && g.kind === "move" && g.target) setLayout((all) => placeWidget(all, g.id, g.target!));
    if (g && cancelled && g.kind === "resize") change(g.id, { size: g.size });
    gesture.current = null; setDragged(null); setTarget(null);
  }
  const visible = layout.filter((w) => w.visible && widgetIds.includes(w.id));
  return <>
    <section aria-label={t("Customize home")} className="sticky top-0 z-20 mb-5 rounded-2xl border border-primary/40 bg-background/95 p-3 shadow-lg backdrop-blur">
      <h2 className="font-display text-2xl font-bold uppercase">{t("Customize home")}</h2>
      <p className="my-2 text-sm text-muted-foreground">{t("Drag tiles by the grip. Drag the corner to resize, or use the size buttons.")}</p>
      <div className="flex flex-wrap gap-2">
        <Button disabled={saving} onClick={async () => { if (await update({ home_layout: layout })) { toast.success(t("Home layout saved")); onClose(); } }}>{t(saving ? "Saving…" : "Save")}</Button>
        <Button disabled={saving} variant="secondary" onClick={onClose}>{t("Cancel")}</Button>
        <Button disabled={saving} variant="ghost" size="icon" aria-label={t("Reset layout")} onClick={() => setLayout(defaultLayout.map((w) => ({ ...w })))}><RotateCcw /></Button>
      </div>
    </section>
    <div className="grid grid-cols-2 gap-4" role="region" aria-label={t("Home widgets")}>
      {visible.map((w, index) => <section key={w.id} data-edit-widget={w.id} data-widget={w.id} data-testid={`widget-${w.id}`} aria-label={t(widgetNames[w.id])}
        className={`relative min-w-0 rounded-3xl border-2 border-dashed transition-[opacity,box-shadow] motion-reduce:transition-none ${w.size === "small" ? "col-span-1" : "col-span-2"} ${target === w.id ? "border-primary ring-4 ring-primary/30" : "border-primary/50"} ${dragged === w.id ? "opacity-50" : ""}`}>
        <fieldset disabled={saving} className="flex min-w-0 flex-wrap items-center gap-1 rounded-t-3xl bg-secondary p-2">
          <button className="flex h-10 w-10 touch-none items-center justify-center rounded-xl bg-primary text-primary-foreground disabled:opacity-50" aria-label={`${t("Drag tile")}: ${t(widgetNames[w.id])}`}
            onPointerDown={(e) => begin(e, w, "move")} onPointerMove={move} onPointerUp={() => end()} onPointerCancel={() => end(true)}
            onKeyDown={(e) => { if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); setLayout((all) => moveWidget(all, w.id, e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 1)); } }}><GripVertical className="h-5 w-5" /></button>
          <Button size="icon" variant="ghost" aria-label={`${t("Move up")}: ${t(widgetNames[w.id])}`} disabled={index === 0 || saving} onClick={() => setLayout((all) => placeWidget(all, w.id, visible[index - 1]!.id))}><ArrowUp className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" aria-label={`${t("Move down")}: ${t(widgetNames[w.id])}`} disabled={index === visible.length - 1 || saving} onClick={() => setLayout((all) => placeWidget(all, w.id, visible[index + 1]!.id))}><ArrowDown className="h-4 w-4" /></Button>
          <Button size="icon" variant="ghost" className="ml-auto" aria-label={`${t("Hide")}: ${t(widgetNames[w.id])}`} onClick={() => change(w.id, { visible: false })}><X className="h-4 w-4" /></Button>
        </fieldset>
        <div inert className="pointer-events-none select-none overflow-hidden rounded-3xl">{renderWidget(w)}</div>
        <fieldset disabled={saving} className="flex flex-wrap items-center gap-1 p-2 pr-11">
          {(["small", "wide", "large"] as const).map((size) => <button key={size} className={`min-h-9 rounded-lg px-2 text-xs font-semibold ${w.size === size ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground"}`} aria-pressed={w.size === size} aria-label={`${t(size.charAt(0).toUpperCase() + size.slice(1))}: ${t(widgetNames[w.id])}`} onClick={() => change(w.id, { size })}>{t(size.charAt(0).toUpperCase() + size.slice(1))}</button>)}
        </fieldset>
        <button disabled={saving} aria-label={`${t("Resize tile")}: ${t(widgetNames[w.id])}`} className="absolute bottom-1 right-1 flex h-10 w-10 touch-none items-center justify-center rounded-xl bg-primary text-primary-foreground"
          onPointerDown={(e) => begin(e, w, "resize")} onPointerMove={move} onPointerUp={() => end()} onPointerCancel={() => end(true)}
          onKeyDown={(e) => { if (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); change(w.id, { size: resizedWidget(w.size, e.key === "ArrowLeft" ? -80 : e.key === "ArrowRight" ? 80 : 0, e.key === "ArrowUp" ? -80 : e.key === "ArrowDown" ? 80 : 0) }); } }}><Maximize2 className="h-4 w-4" /></button>
      </section>)}
    </div>
    {layout.some((w) => !w.visible) ? <section className="mt-5 rounded-2xl border border-border p-3"><h3 className="mb-3 font-semibold">{t("Hidden tiles")}</h3><div className="flex flex-wrap gap-2">{layout.filter((w) => !w.visible).map((w) => <Button key={w.id} disabled={saving} variant="secondary" onClick={() => change(w.id, { visible: true })}>{t("Show")}: {t(widgetNames[w.id])}</Button>)}</div></section> : null}
  </>;
}
