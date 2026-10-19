import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { LayoutDashboard, FileCode2, Github, GraduationCap, Search, BookMarked, Zap, Stethoscope, Library, ArrowLeft } from "lucide-react";
import { ensurePersonalSession } from "@/lib/personal-session";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    await ensurePersonalSession();
    const { data } = await supabase.auth.getSession();
    return { user: data.session?.user ?? null };
  },

  component: AppLayout,
});

const NAV = [
  { to: "/hub", label: "Painel", icon: LayoutDashboard },
  { to: "/analisar", label: "Analisar código", icon: FileCode2 },
  { to: "/aprender", label: "Aprender", icon: GraduationCap },
  { to: "/questoes", label: "Biblioteca de questões", icon: Library },
  { to: "/pesquisar", label: "Pesquisar", icon: Search },
  { to: "/dicionario", label: "Dicionário", icon: BookMarked },
  { to: "/git-doctor", label: "Git Doctor", icon: Stethoscope },
  { to: "/github", label: "GitHub", icon: Github },
] as const;

function AppLayout() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <div className="min-h-screen flex">
      <aside className="hidden md:flex w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
        <Link to="/hub" className="flex items-center gap-2 px-5 py-5 border-b border-sidebar-border">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary"><Zap className="h-4 w-4" /></div>
          <span className="font-mono text-base font-semibold">arsenal<span className="text-primary">.tech</span></span>
        </Link>
        <nav className="flex-1 space-y-1 p-3">
          {NAV.map((item) => {
            const active = pathname === item.to || (item.to !== "/hub" && pathname.startsWith(item.to));
            return (
              <Link key={item.to} to={item.to} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"}`}>
                <item.icon className="h-4 w-4" />{item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex-1 min-w-0">
        <div className="sticky top-0 z-40 flex items-center justify-end border-b border-border bg-background/95 px-4 py-3 backdrop-blur">
          <Link
            to="/"
            aria-label="Voltar ao menu principal"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:border-primary/50 hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" />
            Menu principal
          </Link>
        </div>
        <div className="md:hidden flex items-center gap-2 border-b border-border p-3">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="rounded-md px-2 py-1 text-xs bg-secondary">
              <n.icon className="h-3.5 w-3.5 inline mr-1" />{n.label}
            </Link>
          ))}
        </div>
        <main className="p-6 md:p-10 max-w-6xl mx-auto"><Outlet /></main>
      </div>
    </div>
  );
}
