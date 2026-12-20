import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Dumbbell } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — RepLog" },
      { name: "description", content: "Sign in to track your workouts." },
      { property: "og:title", content: "Sign in — RepLog" },
      { property: "og:description", content: "Sign in to track your workouts." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  function afterSignIn() {
    const pending = sessionStorage.getItem("replog-pending-plan");
    if (pending) {
      sessionStorage.removeItem("replog-pending-plan");
      navigate({ to: "/share", hash: `plan=${encodeURIComponent(pending)}`, replace: true });
    } else navigate({ to: "/home", replace: true });
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        afterSignIn();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) afterSignIn();
        else setSent(true);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const input =
    "h-14 w-full rounded-2xl border border-input bg-card px-4 text-lg text-foreground outline-hidden focus:ring-2 focus:ring-ring";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-10">
      <div className="mb-8 flex items-center gap-2 text-primary">
        <Dumbbell className="h-7 w-7" />
        <span className="font-display text-2xl font-bold uppercase tracking-wider">RepLog</span>
      </div>
      {sent ? (
        <div className="rounded-2xl bg-card p-6">
          <h1 className="text-3xl font-bold uppercase">Check your email</h1>
          <p className="mt-2 text-muted-foreground">
            We sent a confirmation link to {email}. Open it, then come back and sign in.
          </p>
          <button
            className="mt-6 h-12 w-full rounded-2xl bg-secondary font-semibold"
            onClick={() => {
              setSent(false);
              setMode("signin");
            }}
          >
            Back to sign in
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <h1 className="text-4xl font-extrabold uppercase">
            {mode === "signin" ? "Welcome back" : "Create account"}
          </h1>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-muted-foreground">Email</span>
            <input className={input} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm text-muted-foreground">Password</span>
            <input
              className={input}
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signin" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="mt-2 h-14 rounded-2xl bg-primary text-lg font-bold uppercase tracking-wide text-primary-foreground disabled:opacity-60"
          >
            {busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Sign up"}
          </button>
          <button
            type="button"
            className="h-12 text-muted-foreground"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          >
            {mode === "signin" ? "No account yet? Sign up" : "Already have an account? Sign in"}
          </button>
        </form>
      )}
    </main>
  );
}
