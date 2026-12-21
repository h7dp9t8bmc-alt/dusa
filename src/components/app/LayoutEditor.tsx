import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { defaultLayout, moveWidget, widgetNames, type Widget, type WidgetId } from "@/lib/preferences";
import { usePreferences } from "./PreferencesProvider";
export function LayoutEditor({ onClose }: { onClose: () => void }) {
  const { preferences, update, saving, t } = usePreferences();
  const [layout, setLayout] = useState<Widget[]>(preferences.home_layout);
  const [dragged, setDragged] = useState<WidgetId | null>(null);
  const change = (id: WidgetId, patch: Partial<Widget>) => setLayout((all) => all.map((w) => w.id === id ? { ...w, ...patch } : w));
  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl">
      <DialogTitle className="font-display text-3xl uppercase">{t("Customize home")}</DialogTitle>
      <DialogDescription>{t("Arrange, resize or hide your tiles. Changes are saved to your account.")}</DialogDescription>
      <fieldset disabled={saving} className="space-y-3">
        <ol className="space-y-3">
          {layout.map((w, index) => <li key={w.id} draggable onDragStart={() => setDragged(w.id)} onDragOver={(e) => e.preventDefault()} onDrop={() => {
            if (!dragged || dragged === w.id) return;
            const source = layout.find((item) => item.id === dragged); if (!source) return;
            const rest = layout.filter((item) => item.id !== dragged); rest.splice(index, 0, source); setLayout(rest); setDragged(null);
          }} className="rounded-2xl bg-card p-3">
            <div className="mb-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
              <GripVertical className="h-5 w-5 text-muted-foreground" />
              <span className="font-display text-xl font-bold uppercase">{t(widgetNames[w.id])}</span>
              <div className="flex gap-1">
                <Button size="icon" variant="secondary" aria-label={`${t("Move up")}: ${t(widgetNames[w.id])}`} disabled={index === 0} onClick={() => setLayout((all) => moveWidget(all, w.id, -1))}><ArrowUp /></Button>
                <Button size="icon" variant="secondary" aria-label={`${t("Move down")}: ${t(widgetNames[w.id])}`} disabled={index === layout.length - 1} onClick={() => setLayout((all) => moveWidget(all, w.id, 1))}><ArrowDown /></Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["small", "wide", "large"] as const).map((size) => <Button key={size} size="sm" aria-pressed={w.size === size} variant={w.size === size ? "default" : "secondary"} onClick={() => change(w.id, { size })}>{t(size.charAt(0).toUpperCase() + size.slice(1))}</Button>)}
              <Button size="sm" aria-pressed={w.visible} variant="outline" onClick={() => change(w.id, { visible: !w.visible })}>{t(w.visible ? "Hide" : "Show")}</Button>
            </div>
          </li>)}
        </ol>
        <Button variant="ghost" onClick={() => setLayout(defaultLayout.map((w) => ({ ...w })))}><RotateCcw />{t("Reset layout")}</Button>
      </fieldset>
      <Button disabled={saving} className="h-12" onClick={async () => { const success = await update({ home_layout: layout }); if (success) onClose(); }}>{t(saving ? "Saving…" : "Save")}</Button>
    </DialogContent>
  </Dialog>;
}
