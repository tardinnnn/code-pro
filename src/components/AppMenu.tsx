import { Link, useRouterState } from "@tanstack/react-router";
import { useState } from "react";
import {
  Menu, X, Zap, FileCode2, GraduationCap, Library, Search,
  BookMarked, Stethoscope, Github, Layers, ShieldCheck, Sparkles, Home,
  Scale, FlaskConical, Shapes,
} from "lucide-react";

export const MENU_GROUPS = [
  {
    label: "Principal",
    items: [
      { to: "/", label: "Início", icon: Home },
      { to: "/analisar", label: "Analisar código", icon: FileCode2 },
      { to: "/github", label: "GitHub", icon: Github },
    ],
  },
  {
    label: "Estudo",
    items: [
      { to: "/aprender", label: "Aprender", icon: GraduationCap },
      { to: "/questoes", label: "Biblioteca de questões", icon: Library },
      { to: "/pesquisar", label: "Pesquisar", icon: Search },
      { to: "/dicionario", label: "Dicionário", icon: BookMarked },
      { to: "/git-doctor", label: "Git Doctor", icon: Stethoscope },
    ],
  },
  {
    label: "Referência",
    items: [
      { to: "/exemplos", label: "Exemplos", icon: Sparkles },
      { to: "/exemplos-por-stack", label: "Exemplos por stack", icon: Layers },
      { to: "/exemplo-projeto", label: "Exemplo de projeto", icon: FlaskConical },
      { to: "/compatibilidade", label: "Compatibilidade", icon: Shapes },
      { to: "/metodologia", label: "Metodologia", icon: ShieldCheck },
      { to: "/planos", label: "Planos e limites", icon: Scale },
    ],
  },
] as const;

/** Links primários exibidos inline no header em telas largas (o drawer continua existindo). */
const PRIMARY_LINKS = [
  { to: "/analisar", label: "Analisar" },
  { to: "/aprender", label: "Aprender" },
  { to: "/pesquisar", label: "Pesquisar" },
  { to: "/dicionario", label: "Dicionário" },
  { to: "/git-doctor", label: "Git Doctor" },
  { to: "/github", label: "GitHub" },
] as const;

/** Barra superior com menu hambúrguer lateral — padrão de navegação de todo o sistema. */
export function AppTopBar({ right }: { right?: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        className={`fixed inset-0 z-40 bg-background/70 backdrop-blur-sm transition-opacity ${open ? "opacity-100" : "pointer-events-none opacity-0"}`}
      />
      <aside
        aria-label="Menu de funcionalidades"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground shadow-2xl transition-transform duration-300 ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between border-b border-sidebar-border px-5 py-4">
          <span className="font-mono font-semibold">arsenal<span className="text-primary">.tech</span></span>
          <button onClick={() => setOpen(false)} aria-label="Fechar menu" className="rounded-md p-1.5 hover:bg-sidebar-accent">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto p-4">
          {MENU_GROUPS.map((g) => (
            <div key={g.label}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</p>
              <div className="space-y-1">
                {g.items.map((i) => {
                  const active = i.to === "/" ? pathname === "/" : pathname.startsWith(i.to);
                  return (
                    <Link
                      key={i.to}
                      to={i.to}
                      onClick={() => setOpen(false)}
                      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-sidebar-accent text-sidebar-foreground" : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"}`}
                    >
                      <i.icon className="h-4 w-4 text-primary" />
                      {i.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <header className="relative z-30 flex items-center gap-3 px-5 py-5">
        <button
          onClick={() => setOpen(true)}
          aria-label="Abrir menu"
          className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-card/60 backdrop-blur transition hover:border-primary/50"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
            <Zap className="h-5 w-5" />
          </div>
          <span className="font-mono text-lg font-semibold">arsenal<span className="text-primary">.tech</span></span>
        </Link>
        <nav aria-label="Navegação principal" className="ml-4 hidden items-center gap-1 lg:flex">
          {PRIMARY_LINKS.map((l) => {
            const active = pathname.startsWith(l.to);
            return (
              <Link
                key={l.to}
                to={l.to}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${active ? "bg-primary/15 text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
        {right && <div className="ml-auto flex items-center gap-3">{right}</div>}
      </header>
    </>
  );
}
