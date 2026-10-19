import { createFileRoute, Link } from "@tanstack/react-router";
import { AppTopBar } from "@/components/AppMenu";
import { createFileRoute } from '@tanstack/react-router'
import { ArrowRight, FileCode2, GraduationCap, Search, BookMarked, Stethoscope, Github } from "lucide-react";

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

const TILES = [
  { to: "/analisar", icon: FileCode2, title: "Analisar", desc: "Raio-X, bugs e segurança" },
  { to: "/aprender", icon: GraduationCap, title: "Aprender", desc: "Quizzes e desafios" },
  { to: "/pesquisar", icon: Search, title: "Pesquisar", desc: "Estudo dirigido" },
  { to: "/dicionario", icon: BookMarked, title: "Dicionário", desc: "Erros e conceitos" },
  { to: "/git-doctor", icon: Stethoscope, title: "Git Doctor", desc: "Resolva problemas do Git" },
  { to: "/github", icon: Github, title: "GitHub", desc: "Publique seus projetos" },
] as const;

function Landing() {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />

      <AppTopBar />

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
