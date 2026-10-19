import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight, Menu, X, Zap, LayoutDashboard, FileCode2, GraduationCap, Library, Search,
  BookMarked, Stethoscope, Github, Layers, ShieldCheck, Sparkles,
} from "lucide-react";

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Arsenal Tech — Seu laboratório pessoal de código" },
      { name: "description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { property: "og:title", content: "Arsenal Tech" },
      { property: "og:description", content: "Seu laboratório pessoal para dominar o código gerado por IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const GROUPS = [
  {
    label: "Principal",
    items: [
      { to: "/hub", label: "Painel", icon: LayoutDashboard },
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
      { to: "/metodologia", label: "Metodologia", icon: ShieldCheck },
    ],
  },
] as const;

const TILES = [
  { to: "/analisar", icon: FileCode2, title: "Analisar", desc: "Raio-X, bugs e segurança" },
  { to: "/aprender", icon: GraduationCap, title: "Aprender", desc: "Quizzes e desafios" },
  { to: "/pesquisar", icon: Search, title: "Pesquisar", desc: "Estudo dirigido" },
  { to: "/dicionario", icon: BookMarked, title: "Dicionário", desc: "Erros e conceitos" },
  { to: "/git-doctor", icon: Stethoscope, title: "Git Doctor", desc: "Resolva problemas do Git" },
  { to: "/github", icon: Github, title: "GitHub", desc: "Publique seus projetos" },
] as const;

function Landing() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />

      {/* Menu lateral */}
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
          {GROUPS.map((g) => (
            <div key={g.label}>
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.label}</p>
              <div className="space-y-1">
                {g.items.map((i) => (
                  <Link
                    key={i.to}
                    to={i.to}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-sidebar-foreground/80 transition hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  >
                    <i.icon className="h-4 w-4 text-primary" />
                    {i.label}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </nav>
      </aside>

      <header className="relative z-10 flex items-center gap-3 px-5 py-5">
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
      </header>

      <main className="relative z-10 mx-auto grid max-w-6xl items-center gap-12 px-6 pt-10 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
        <section>
          <h1 className="text-4xl font-bold leading-tight sm:text-6xl">
            Seu laboratório<br />
            <span className="text-gradient">de código.</span>
          </h1>
          <p className="mt-5 max-w-md text-muted-foreground">
            Analise, estude e publique — tudo em um só lugar.
          </p>
          <Link
            to="/analisar"
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90"
          >
            Começar uma análise <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {TILES.map((t) => (
            <Link
              key={t.to}
              to={t.to}
              className="group rounded-xl border border-border bg-card/70 p-5 backdrop-blur transition hover:-translate-y-0.5 hover:border-primary/50"
            >
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                <t.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold">{t.title}</h3>
              <p className="mt-1 text-xs text-muted-foreground">{t.desc}</p>
            </Link>
          ))}
        </section>
      </main>
    </div>
  );
}
