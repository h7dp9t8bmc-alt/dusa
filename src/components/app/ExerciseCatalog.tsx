import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { usePreferences } from "@/components/app/PreferencesProvider";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { bodyAreas, exerciseTypes, exercisesForGroup, matchingExercise, cardioCatalog, cardioPhases, cardioTrainingCatalog, cardioTrainingTypes, parseMinutes, type CardioExercise, type CatalogExercise } from "@/lib/exercise-catalog";
import type { Exercise } from "@/lib/db";

export function ExerciseCatalog({ exercises, used, busy, ready, onSelect, onSelectCardio, onRemove }: {
  exercises: Exercise[]; used: Set<string>; busy: boolean; ready: boolean;
  onSelect: (entry: CatalogExercise) => Promise<void>;
  onSelectCardio: (entry: CardioExercise, minutes: number) => Promise<void>;
  onRemove: (exerciseId: string) => Promise<void>;
}) {
  const { t, preferences } = usePreferences();
  const [minutes, setMinutes] = useState("5");
  const duration = parseMinutes(minutes);
  const cardioButtons = (entries: readonly CardioExercise[]) => entries.map((entry) => {
    const existing = matchingExercise(entry, exercises);
    const added = !!existing && used.has(existing.id);
    const name = preferences.language === "de" ? entry.de : entry.name;
    return <button key={entry.name} disabled={busy || !ready || (!added && duration === null)}
      onClick={() => { if (added && existing) void onRemove(existing.id); else if (duration !== null) void onSelectCardio(entry, duration); }}
      aria-label={`${t(added ? "Remove" : "Add")}: ${name}`}
      className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left disabled:opacity-50 ${added ? "bg-muted" : "bg-secondary"}`}>
      <span className={`min-w-0 break-words ${added ? "text-muted-foreground" : ""}`}>{name.split(" · ")[1]}{duration !== null ? ` · ${duration} min` : ""}</span>
      {added ? <Minus strokeWidth={3} className="h-6 w-6 shrink-0 text-accent" /> : <Plus className="h-5 w-5 shrink-0" />}
    </button>;
  });
  return <section aria-label={t("Choose by muscle group")} className="mb-5">
    <p className="mb-3 text-sm text-muted-foreground">{t("Choose a body area, an exercise type, then a muscle group and an exercise.")}</p>
    <Accordion type="single" collapsible className="space-y-2">
      <AccordionItem value="cardio" className="rounded-2xl border border-border bg-card px-4">
        <AccordionTrigger className="text-base font-bold">{t("Warm-up/Cool-down")}</AccordionTrigger>
        <AccordionContent>
          <label className="mb-3 block font-semibold">{t("Duration (minutes)")}
            <input value={minutes} onChange={(e) => setMinutes(e.target.value)} inputMode="decimal" className="mt-2 h-12 w-full rounded-xl bg-secondary px-3" />
          </label>
          {duration === null ? <p role="alert" className="mb-3 text-sm text-destructive">{t("Enter a duration greater than 0 and up to 600 minutes.")}</p> : null}
          <Accordion type="single" collapsible>
            {cardioPhases.map((phase) => <AccordionItem key={phase} value={phase}>
              <AccordionTrigger>{t(phase)}</AccordionTrigger>
              <AccordionContent><section aria-label={t(phase)} className="space-y-2">
                {cardioButtons(cardioCatalog.filter((entry) => entry.phase === phase))}
              </section></AccordionContent>
            </AccordionItem>)}
          </Accordion>
        </AccordionContent>
      </AccordionItem>
      {bodyAreas.map((area) => <AccordionItem key={area.name} value={area.name} className="rounded-2xl border border-border bg-card px-4">
        <AccordionTrigger className="text-base font-bold">{t(area.name)}</AccordionTrigger>
        <AccordionContent>
          <Accordion type="single" collapsible>
            {exerciseTypes.map((type) => <AccordionItem key={type.id} value={type.id}>
              <AccordionTrigger className="font-semibold">{t(type.name)}</AccordionTrigger>
              <AccordionContent>
                <section aria-label={`${t(area.name)} · ${t(type.name)}`} className="rounded-xl border border-border px-3">
                <Accordion type="single" collapsible>
            {area.groups.map((group) => <AccordionItem key={group} value={group}>
              <AccordionTrigger>{t(group)}</AccordionTrigger>
              <AccordionContent className="space-y-2">
                {exercisesForGroup(group, type.id).map((entry) => {
                  const existing = matchingExercise(entry, exercises);
                  const added = !!existing && used.has(existing.id);
                  const name = preferences.language === "de" ? entry.de : entry.name;
                  return <button key={entry.name} disabled={busy || !ready} onClick={() => added && existing ? onRemove(existing.id) : onSelect(entry)}
                    aria-label={`${t(added ? "Remove" : "Add")}: ${name}`}
                    className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left disabled:opacity-50 ${added ? "bg-muted" : "bg-secondary"}`}>
                    <span className={`min-w-0 break-words ${added ? "text-muted-foreground" : ""}`}>{name}</span>
                    {added ? <Minus strokeWidth={3} className="h-6 w-6 shrink-0 text-accent" /> : <Plus className="h-5 w-5 shrink-0" />}
                  </button>;
                })}
                {!exercisesForGroup(group, type.id).length ? <p className="py-2 text-sm text-muted-foreground">{t("No exercises in this selection yet. You can still add your own exercise below.")}</p> : null}
              </AccordionContent>
            </AccordionItem>)}
                </Accordion>
                </section>
              </AccordionContent>
            </AccordionItem>)}
          </Accordion>
        </AccordionContent>
      </AccordionItem>)}
      <AccordionItem value="cardio-training" className="rounded-2xl border border-border bg-card px-4">
        <AccordionTrigger className="text-base font-bold">{t("Cardio training")}</AccordionTrigger>
        <AccordionContent>
          <label className="mb-3 block font-semibold">{t("Duration (minutes)")}
            <input value={minutes} onChange={(e) => setMinutes(e.target.value)} inputMode="decimal" className="mt-2 h-12 w-full rounded-xl bg-secondary px-3" />
          </label>
          {duration === null ? <p role="alert" className="mb-3 text-sm text-destructive">{t("Enter a duration greater than 0 and up to 600 minutes.")}</p> : null}
          <Accordion type="single" collapsible>
            {cardioTrainingTypes.map((type) => <AccordionItem key={type.id} value={type.id}>
              <AccordionTrigger>{t(type.name)}</AccordionTrigger>
              <AccordionContent><section aria-label={`${t("Cardio training")} · ${t(type.name)}`} className="space-y-2">
                {cardioButtons(cardioTrainingCatalog.filter((entry) => entry.category === type.id))}
              </section></AccordionContent>
            </AccordionItem>)}
          </Accordion>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  </section>;
}
