import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { normalizePreferences, type Preferences } from "@/lib/preferences";
import { translate } from "@/lib/translations";

type State = { preferences: Preferences; saving: boolean; loading: boolean; userId: string | null; update: (patch: Partial<Preferences>) => Promise<boolean>; t: (text: string) => string };
const defaults = normalizePreferences({});
const Context = createContext<State>({ preferences: defaults, saving: false, loading: false, userId: null, update: async () => false, t: (s) => s });
export const usePreferences = () => useContext(Context);
export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [guest, setGuest] = useState(defaults);
  const qc = useQueryClient();
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => { if (active) setUserId(data.session?.user.id ?? null); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUserId(session?.user.id ?? null));
    return () => { active = false; data.subscription.unsubscribe(); };
  }, []);
  const key = ["preferences", userId];
  const query = useQuery({ queryKey: key, enabled: !!userId, queryFn: async () => {
    const { data, error } = await supabase.from("user_settings").select("language,accent,home_layout").eq("user_id", userId!).maybeSingle();
    if (error) throw new Error(error.message);
    return normalizePreferences(data);
  } });
  const p = userId ? query.data ?? defaults : guest;
  const t = useMemo(() => (text: string) => translate(p.language, text), [p.language]);
  const mutation = useMutation({ mutationFn: async (next: Preferences) => {
    if (!userId) throw new Error("Sign in");
    const { error } = await supabase.from("user_settings").upsert({ user_id: userId, ...next, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    return next;
  }, onSuccess: (next) => qc.setQueryData(key, next), onError: () => toast.error(t("Could not save settings. Please try again.")) });
  useEffect(() => {
    document.documentElement.dataset["accent"] = p.accent;
    document.documentElement.lang = p.language;
  }, [p.accent, p.language]);
  return <Context.Provider value={{ preferences: p, userId, saving: mutation.isPending, loading: !!userId && query.isPending,
    update: async (patch) => { if (!userId) { setGuest(normalizePreferences({ ...p, ...patch })); return true; } try { await mutation.mutateAsync(normalizePreferences({ ...p, ...patch })); return true; } catch { return false; } }, t }}>
    {query.isError ? <div role="alert" className="mx-auto max-w-md rounded-lg bg-card p-3 text-sm">{t("Could not load settings. Please try again.")} <button onClick={() => query.refetch()} className="underline">{t("Try again")}</button></div> : null}
    {children}
  </Context.Provider>;
}
