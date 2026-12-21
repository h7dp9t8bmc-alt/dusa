import { usePreferences } from "@/components/app/PreferencesProvider";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { createExercise, keys, listExercises } from "@/lib/db";
import { AppHeader, Screen } from "@/components/app/AppHeader";

export const Route = createFileRoute("/_authenticated/exercises")({
  head: () => ({ meta: [{ title: "Exercises — RepLog" }, { name: "description", content: "Add, rename and remove your exercises." }, { property: "og:title", content: "Exercises — RepLog" }, { property: "og:description", content: "Add, rename and remove your exercises." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Exercises,
});

function Exercises() {
  const { t } = usePreferences();
  const qc = useQueryClient();
  const exercises = useQuery({ queryKey: keys.exercises, queryFn: listExercises });
  const [name, setName] = useState("");
  const refresh = () => qc.invalidateQueries();

  async function add() {
    const n = name.trim();
    if (!n) return;
    try { await createExercise(n); setName(""); refresh(); } catch (e) { toast.error((e as Error).message); }
  }
  async function rename(id: string, old: string, value: string) {
    const n = value.trim();
    if (!n || n === old) return;
    const { error } = await supabase.from("exercises").update({ name: n }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success(t("Renamed")); refresh(); }
  }
  async function remove(id: string, n: string) {
    if (!window.confirm(`${t("Delete")} "${n}"? ${t("It will also be removed from your plans and its logged sets will be deleted.")}`)) return;
    const { error } = await supabase.from("exercises").delete().eq("id", id);
    if (error) toast.error(error.message); else refresh();
  }

  return (
    <Screen>
      <AppHeader title={t("Exercises")} back={{ to: "/plans" }} />
      <form onSubmit={(e) => { e.preventDefault(); add(); }} className="mb-6 flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("New exercise name")} aria-label={t("New exercise name")} className="h-14 min-w-0 flex-1 rounded-2xl border border-input bg-card px-4 text-lg outline-hidden" />
        <button className="h-14 rounded-2xl bg-primary px-5 font-bold uppercase text-primary-foreground">{t("Add")}</button>
      </form>
      <ul className="flex flex-col gap-3">
        {exercises.data?.map((e) => (
          <li key={e.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-2xl bg-card p-2 pl-3">
            <input key={e.name} defaultValue={e.name} aria-label={`${t("Name of")} ${e.name}`} onBlur={(ev) => rename(e.id, e.name, ev.target.value)} onKeyDown={(ev) => { if (ev.key === "Enter") ev.currentTarget.blur(); }} className="h-12 min-w-0 rounded-lg bg-transparent px-2 text-lg font-semibold outline-hidden focus:bg-muted" />
            <button aria-label={`${t("Delete")} ${e.name}`} onClick={() => remove(e.id, e.name)} className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary text-destructive"><Trash2 className="h-5 w-5" /></button>
          </li>
        ))}
      </ul>
      {exercises.data?.length === 0 ? <p className="text-muted-foreground">{t("No exercises yet.")}</p> : null}
    </Screen>
  );
}
