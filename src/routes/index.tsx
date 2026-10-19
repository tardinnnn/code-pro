import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { AppTopBar } from "@/components/AppMenu";
import { TiltCard, Floating } from "@/components/TiltCard";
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
        <main className="mx-auto grid max-w-6xl items-center gap-16 px-6 pt-10 pb-16 lg:grid-cols-[1fr_1.1fr] lg:pt-20">
          <section>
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
            <Floating depth={10} mass={2} amp={4} speed={0.6} phase={4.4} tilt={2}>
              <p className="mt-8 text-xs text-muted-foreground">Mexa o mouse e role a página para acelerar o giro</p>
            </Floating>
          </section>

          <section className="grid grid-cols-2 gap-x-10 gap-y-12 sm:grid-cols-3">
            {TILES.map((t, i) => (
              <Floating
                key={t.to}
                depth={[-48, -26, -60, -34, -70, -20][i]}
                mass={[1.4, 0.7, 2.2, 1, 1.8, 0.9][i]}
                amp={[14, 9, 18, 11, 16, 8][i]}
                speed={[0.9, 1.3, 0.7, 1.1, 0.8, 1.4][i]}
                phase={i * 1.9}
                tilt={[6, 4, 8, 5, 7, 3][i]}
                className={i % 3 === 1 ? "sm:translate-y-10" : i % 3 === 2 ? "sm:-translate-y-6" : ""}
              >
                <TiltCard to={t.to}>
                  <div className="grid h-11 w-11 place-items-center rounded-lg bg-primary/20 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <t.icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-foreground">{t.title}</h3>
                  <p className="mt-1 text-xs text-foreground/75">{t.desc}</p>
                </TiltCard>
              </Floating>
            ))}
          </section>
        </main>
      </div>
    </div>
  );
}
