import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AppTopBar } from "@/components/AppMenu";
import { TiltCard, MouseParallax } from "@/components/TiltCard";
import { ArrowRight, FileCode2, GraduationCap, Search, BookMarked, Stethoscope, Github } from "lucide-react";

const HeroScene = lazy(() => import("@/components/HeroScene"));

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
    <div className="relative min-h-[260vh]">
      <div className="fixed inset-0 z-0">
        <ClientOnly fallback={null}>
          <Suspense fallback={null}>
            <HeroScene />
          </Suspense>
        </ClientOnly>
      </div>

      <div className="sticky top-0 z-10 min-h-screen">
        <AppTopBar />
        <main className="mx-auto grid max-w-6xl items-center gap-12 px-6 pt-10 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
          <MouseParallax depth={28}>
          <section className="rounded-3xl border border-border/60 bg-background/70 p-8 shadow-2xl backdrop-blur-md">
            <h1 className="text-4xl font-bold leading-tight sm:text-6xl" style={{ transform: "translateZ(60px)" }}>
              Seu laboratório<br />
              <span className="text-gradient">de código.</span>
            </h1>
            <p className="mt-5 max-w-md text-foreground/85">Analise, estude e publique — tudo em um só lugar.</p>
            <Link
              to="/analisar"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-[0_0_30px_-4px_var(--color-primary)] transition hover:opacity-90"
            >
              Começar uma análise <ArrowRight className="h-4 w-4" />
            </Link>
            <p className="mt-8 text-xs text-muted-foreground">Mexa o mouse e role a página para girar a cena 360°</p>
          </section>
          </MouseParallax>

          <MouseParallax depth={-40}>
          <section className="grid grid-cols-2 gap-5 sm:grid-cols-3">
            {TILES.map((t, i) => (
              <TiltCard key={t.to} to={t.to} className={i % 3 === 1 ? "sm:translate-y-8" : i % 3 === 2 ? "sm:-translate-y-4" : ""}>
                <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/20 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                  <t.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-foreground">{t.title}</h3>
                <p className="mt-1 text-xs text-foreground/75">{t.desc}</p>
              </TiltCard>
            ))}
          </section>
          </MouseParallax>
        </main>
      </div>
    </div>
  );
}
