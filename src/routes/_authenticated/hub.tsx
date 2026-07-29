import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FileCode2, Github, GraduationCap, Search, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/hub")({
  component: Hub,
  head: () => ({ meta: [{ title: "Painel · Arsenal Tech" }, { name: "description", content: "Seu painel de aceleração." }] }),
});

function Hub() {
  const { user } = Route.useRouteContext() as { user: { email?: string; user_metadata?: { display_name?: string } } };
  const name = user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "dev";

  const history = useQuery({
    queryKey: ["history"],
    queryFn: async () => {
      const { data } = await supabase.from("analysis_history").select("id,title,detected_language,created_at").order("created_at", { ascending: false }).limit(5);
      return data ?? [];
    },
  });

  const dictCount = useQuery({
    queryKey: ["dict-count"],
    queryFn: async () => {
      const { count } = await supabase.from("dictionary_entries").select("*", { count: "exact", head: true });
      return count ?? 0;
    },
  });

  const actions = [
    { to: "/analisar", icon: FileCode2, title: "Analisar código", desc: "Cole snippet ou envie .zip para o Raio-X completo." },
    { to: "/github", icon: Github, title: "Conectar GitHub", desc: "Publique repositórios direto do Arsenal em 1 clique." },
    { to: "/aprender", icon: GraduationCap, title: "Estudar", desc: "Quizzes e desafios em editor tipo VS Code." },
    { to: "/pesquisar", icon: Search, title: "Pesquisar tema", desc: "Gera estudo dirigido e alimenta o dicionário global." },
  ];

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm text-muted-foreground">Bem-vindo,</p>
        <h1 className="text-3xl font-bold">{name} 👋</h1>
        <p className="mt-2 text-muted-foreground">O que vamos construir hoje?</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {actions.map((a) => (
          <Link key={a.to} to={a.to} className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/50">
            <div className="flex items-start justify-between">
              <a.icon className="h-6 w-6 text-primary" />
              <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:translate-x-1 transition" />
            </div>
            <h3 className="mt-4 font-semibold">{a.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{a.desc}</p>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold">Últimas análises</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {history.data?.length ? history.data.map((h) => (
              <li key={h.id} className="flex items-center justify-between border-b border-border/50 pb-2 last:border-0">
                <span className="truncate">{h.title}</span>
                <span className="text-xs text-muted-foreground font-mono">{h.detected_language ?? "—"}</span>
              </li>
            )) : <li className="text-sm text-muted-foreground">Nenhuma análise ainda. Comece pela aba <Link to="/analisar" className="text-primary">Analisar</Link>.</li>}
          </ul>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <h3 className="font-semibold">Arsenal coletivo</h3>
          <p className="mt-3 text-4xl font-bold font-mono text-gradient">{dictCount.data ?? 0}</p>
          <p className="mt-1 text-sm text-muted-foreground">entradas no dicionário global</p>
          <Link to="/dicionario" className="mt-4 inline-flex items-center gap-1 text-sm text-primary hover:underline">Explorar <ArrowRight className="h-3.5 w-3.5" /></Link>
        </div>
      </div>
    </div>
  );
}
