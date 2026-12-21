import { usePreferences } from "@/components/app/PreferencesProvider";
import { Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { AppMenu } from "./AppMenu";
import type { ReactNode } from "react";

/** Where the header's back button leads. Add a variant here for new screens. */
export type BackTarget =
  | { to: "/home" }
  | { to: "/plans" }
  | { to: "/cycles" }
  | { to: "/train/$trainingId"; params: { trainingId: string } };

export function AppHeader({
  title,
  back,
  right,
}: {
  title: string;
  back?: BackTarget;
  right?: ReactNode;
}) {
  const { t } = usePreferences();
  return (
    <header className="sticky top-0 z-10 -mx-4 mb-4 grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 border-b border-border bg-background/90 px-4 py-3 backdrop-blur">
      {back ? (
        <Link
          {...back}
          aria-label={t("Back")}
          className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-foreground"
        >
          <ChevronLeft className="h-6 w-6" />
        </Link>
      ) : (
        <span />
      )}
      <h1 className="truncate text-2xl font-bold uppercase tracking-wide">{title}</h1>
      <div className="flex shrink-0 items-center gap-1">{right}<AppMenu /></div>
    </header>
  );
}

export function Screen({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  return <div className="mx-auto min-h-screen w-full max-w-md px-4 pb-32">{children}</div>;
}

export function BottomBar({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-md gap-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {children}
      </div>
    </div>
  );
}
