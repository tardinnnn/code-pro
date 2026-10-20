import { createFileRoute, Outlet } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ensurePersonalSession } from "@/lib/personal-session";
import { AppTopBar } from "@/components/AppMenu";

let sessionPromise: Promise<import("@supabase/supabase-js").User | null> | null = null;

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // Sessão fica em memória: navegações seguintes são instantâneas.
    if (!sessionPromise) {
      sessionPromise = (async () => {
        await ensurePersonalSession();
        const { data } = await supabase.auth.getSession();
        return data.session?.user ?? null;
      })();
      sessionPromise.catch(() => { sessionPromise = null; });
    }
    return { user: await sessionPromise };
  },
  component: AppLayout,
});

function AppLayout() {
  return (
    <div className="min-h-screen relative">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-20 [mask-image:radial-gradient(ellipse_at_top,black,transparent_60%)]" />
      <AppTopBar />
      <main className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-4"><Outlet /></main>
    </div>
  );
}
