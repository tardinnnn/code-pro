import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AppTopBar } from "@/components/AppMenu";
import { TiltCard, Floating } from "@/components/TiltCard";
import { PhysicsTiles, type PhysicsBody } from "@/components/PhysicsTiles";
import { ArrowRight, FileCode2, GraduationCap, Search, BookMarked, Stethoscope, Github, Upload, Sparkles, Scale, ShieldCheck } from "lucide-react";

const HeroScene = lazy(() => import("@/components/HeroScene"));

export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Arsenal Tech — Seu laboratório pessoal de código" },
      { name: "description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { property: "og:title", content: "Arsenal Tech — Seu laboratório pessoal de código" },
      { property: "og:description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-image.svg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Arsenal Tech — Seu laboratório pessoal de código" },
      { name: "twitter:description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { name: "twitter:image", content: "/og-image.svg" },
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

const BODIES: PhysicsBody[] = [
  { depth: -60, mass: 1.4, amp: 22, speed: 0.9, phase: 0, tilt: 6 },
  { depth: 30, mass: 0.7, amp: 18, speed: 1.3, phase: 1.9, tilt: 4 },
  { depth: -80, mass: 2.2, amp: 26, speed: 0.7, phase: 3.8, tilt: 8 },
  { depth: 50, mass: 1, amp: 20, speed: 1.1, phase: 5.7, tilt: 5 },
  { depth: -90, mass: 1.8, amp: 24, speed: 0.8, phase: 7.6, tilt: 7 },
  { depth: 40, mass: 0.9, amp: 16, speed: 1.4, phase: 9.5, tilt: 3 },
];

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
        <main className="mx-auto grid max-w-6xl items-center gap-16 px-6 pt-10 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
          <section className="lg:-ml-10 lg:pr-16">
            <Floating depth={34} mass={1.6} amp={10} speed={0.8} phase={0} tilt={5}>
              <h1 className="text-5xl font-bold leading-tight drop-shadow-[0_6px_30px_var(--color-background)] sm:text-7xl">
                Seu laboratório<br />
                <span className="text-gradient">de código.</span>
              </h1>
            </Floating>
            <Floating depth={22} mass={1.1} amp={7} speed={1.1} phase={1.7} tilt={3}>
              <p className="mt-5 max-w-md text-lg text-foreground/90 drop-shadow-[0_2px_12px_var(--color-background)]">Analise, estude e publique — tudo em um só lugar.</p>
            </Floating>
            <Floating depth={16} mass={0.8} amp={6} speed={1.3} phase={3.1} tilt={4} className="w-fit">
              <Link
                to="/analisar"
                className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground shadow-[0_0_30px_-4px_var(--color-primary)] transition hover:opacity-90"
              >
                Começar uma análise <ArrowRight className="h-4 w-4" />
              </Link>
            </Floating>
          </section>

          <PhysicsTiles
            bodies={BODIES}
            className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3"
            itemClassName={(i) => (i % 3 === 1 ? "sm:translate-y-10" : i % 3 === 2 ? "sm:-translate-y-6" : "")}
            render={(i) => {
              const t = TILES[i];
              return (
                <TiltCard to={t.to}>
                  <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/20 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <t.icon className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-lg font-bold text-foreground">{t.title}</h2>
                  <p className="mt-1 text-xs text-foreground/75">{t.desc}</p>
                </TiltCard>
              );
            }}
          />
        </main>
      </div>

      <section aria-labelledby="como-funciona" className="relative z-10 border-t border-border bg-background/90 backdrop-blur">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 id="como-funciona" className="text-3xl font-bold">Como funciona</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6">
              <Upload className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">1. Cole ou envie o projeto</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Um trecho de código gerado por IA ou um .zip inteiro, com monorepos e subpastas. Arquivos{" "}
                <code>.env</code> e segredos são descartados antes de qualquer análise.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6">
              <ShieldCheck className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">2. Receba o Raio-X</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Diagnóstico em português com causa, correção e prevenção: bugs, segurança, pré-requisitos e
                refatorações linha a linha — com critérios públicos na metodologia.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6">
              <Sparkles className="h-6 w-6 text-primary" />
              <h3 className="mt-3 font-semibold">3. Estude e publique</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Quizzes, desafios com editor, dicionário global de erros e conceitos gerados a partir das análises —
                e publicação no GitHub com preview de diff ou Pull Request.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              to="/exemplos"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Ver exemplos reais de saída <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/planos"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-primary/60 hover:text-primary"
            >
              <Scale className="h-4 w-4" /> Planos e limites
            </Link>
            <Link
              to="/metodologia"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-2.5 text-sm font-semibold transition hover:border-primary/60 hover:text-primary"
            >
              <ShieldCheck className="h-4 w-4" /> Metodologia da análise
            </Link>
          </div>
          <p className="mt-4 max-w-3xl text-sm leading-6 text-muted-foreground">
            Sem cadastro neste endereço: é uma implantação de uso pessoal. Temas pesquisados e conceitos das análises
            alimentam o <Link to="/dicionario" className="text-primary underline underline-offset-2 decoration-primary/60">dicionário público</Link> e a{" "}
            <Link to="/questoes" className="text-primary underline underline-offset-2 decoration-primary/60">biblioteca de questões</Link> — o código
            bruto enviado não é publicado.
          </p>
        </div>
      </section>
    </div>
  );
}
