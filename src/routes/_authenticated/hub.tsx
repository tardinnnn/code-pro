import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FileCode2, Github, GraduationCap, Search, BookMarked, Stethoscope, Library } from "lucide-react";

export const Route = createFileRoute("/_authenticated/hub")({
  component: Hub,
  head: () => ({ meta: [{ title: "Painel · Arsenal Tech" }, { name: "description", content: "Seu painel pessoal." }] }),
});

const TILES = [
  { to: "/analisar", icon: FileCode2, title: "Analisar", desc: "Raio-X do código" },
  { to: "/aprender", icon: GraduationCap, title: "Aprender", desc: "Quizzes e desafios" },
  { to: "/questoes", icon: Library, title: "Questões", desc: "Biblioteca global" },
  { to: "/pesquisar", icon: Search, title: "Pesquisar", desc: "Estudo dirigido" },
  { to: "/dicionario", icon: BookMarked, title: "Dicionário", desc: "Erros e conceitos" },
  { to: "/git-doctor", icon: Stethoscope, title: "Git Doctor", desc: "Resolva o Git" },
  { to: "/github", icon: Github, title: "GitHub", desc: "Publique projetos" },
] as const;

function Hub() {
  const history = useQuery({
    queryKey: ["history"],
    queryFn: async () => {
      const { data } = await supabase.from("analysis_history").select("id,title,detected_language,created_at").order("created_at", { ascending: false }).limit(5);
      return data ?? [];
    },
  });

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.4fr]">
      <section>
        <h1 className="text-4xl font-bold leading-tight">
          Olá! <span className="text-gradient">O que vamos fazer?</span>
        </h1>
        <div className="mt-8">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Últimas análises</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {history.data?.length ? history.data.map((h) => (
              <li key={h.id} className="flex items-center justify-between rounded-lg border border-border bg-card/60 px-3 py-2">
                <span className="truncate">{h.title}</span>
                <span className="font-mono text-xs text-muted-foreground">{h.detected_language ?? "—"}</span>
              </li>
            )) : <li className="text-muted-foreground">Nenhuma ainda.</li>}
          </ul>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {TILES.map((t) => (
          <Link key={t.to} to={t.to} className="group rounded-xl border border-border bg-card/70 p-5 transition hover:-translate-y-0.5 hover:border-primary/50">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
              <t.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-semibold">{t.title}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{t.desc}</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
