import { usePreferences } from "@/components/app/PreferencesProvider";
import { useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { NumberWheel } from "@/components/app/NumberWheel";
import { wheelValues } from "@/lib/wheel-values";

export function SetPicker({ setNumber, reps, weight, focus, onSave, onClose }: {
  setNumber: number;
  reps: number;
  weight: number;
  focus: "reps" | "weight";
  onSave: (values: { reps: number; weight: number }) => void;
  onClose: () => void;
}) {
  const { t } = usePreferences();
  const [draft, setDraft] = useState({ reps, weight });
  const repValues = useMemo(() => wheelValues(reps, 1, 100), [reps]);
  const weightValues = useMemo(() => wheelValues(weight, 2.5, 500), [weight]);

  return (
    <Drawer open onOpenChange={(open) => { if (!open) onClose(); }} shouldScaleBackground={false}>
      <DrawerContent className="mx-auto max-w-lg bg-card" aria-describedby={undefined}>
        <DrawerHeader className="flex items-center justify-between text-left">
          <DrawerTitle className="font-display text-2xl font-bold uppercase">{t("Set")} {setNumber}</DrawerTitle>
          <Button variant="ghost" size="icon" aria-label={t("Cancel set changes")} onClick={onClose}><X /></Button>
        </DrawerHeader>
        <DrawerDescription className="sr-only">{t("Set")} {setNumber}: {draft.reps} {t("reps")} {t("at")} {draft.weight} kg.</DrawerDescription>
        <div className="flex gap-4 px-5" data-vaul-no-drag>
          <NumberWheel label={t("Reps")} values={repValues} initialValue={reps} autoFocus={focus === "reps"} onChange={(value) => setDraft((d) => ({ ...d, reps: value }))} />
          <NumberWheel label={t("Weight kg")} values={weightValues} initialValue={weight} autoFocus={focus === "weight"} onChange={(value) => setDraft((d) => ({ ...d, weight: value }))} />
        </div>
        <DrawerFooter className="set-picker-footer">
          <Button className="h-12 text-lg font-bold" onClick={() => onSave(draft)}><Check />{t("Done")}</Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}