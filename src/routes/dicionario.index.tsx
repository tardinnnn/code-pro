import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BookMarked, Search, ArrowLeft, Zap } from "lucide-react";

export const Route = createFileRoute("/dicionario/")({
  component: Dicionario,
  head: () => ({
    meta: [
      { title: "Dicionário Global · Arsenal Tech" },
      { name: "description", content: "Arsenal coletivo de erros, conceitos e temas de tecnologia — alimentado por toda a comunidade." },
      { property: "og:title", content: "Dicionário do Arsenal Tech" },
      { property: "og:description", content: "Erros, conceitos e temas colaborativos." },
    ],
  }),
});

const TYPES = [
  { value: "", label: "Tudo" },
  { value: "erro", label: "🐛 Erros" },
  { value: "conceito", label: "💡 Conceitos" },
  { value: "tema", label: "📚 Temas" },
  { value: "linguagem", label: "🔤 Linguagens" },
  { value: "ferramenta", label: "🛠️ Ferramentas" },
] as const;

function Dicionario() {
  const [q, setQ] = useState("");
  const [type, setType] = useState("");

  const list = useQuery({
    queryKey: ["dictionary", type, q],
    queryFn: async () => {
      let query = supabase.from("dictionary_entries").select("id,slug,title,summary,type,language,tags,created_at").limit(200);
      if (type) {
        query = query.eq("type", type).order("created_at", { ascending: false });
      } else {
        query = query.order("title", { ascending: true });
      }
      if (q) query = query.ilike("title", `%${q}%`);
      const { data } = await query;
      return data ?? [];
    },
  });

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="max-w-5xl mx-auto flex items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary"><Zap className="h-4 w-4" /></div>
            <span className="font-mono text-base font-semibold">arsenal<span className="text-primary">.tech</span></span>
          </Link>
          <Link to="/auth" className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">Contribuir</Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3"><BookMarked className="h-8 w-8 text-primary" /> Dicionário Global</h1>
          <p className="mt-2 text-muted-foreground">Todo erro, todo conceito, todo tema estudado no Arsenal fica aqui. Público, buscável, coletivo.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {TYPES.map((t) => (
            <button key={t.value} onClick={() => setType(t.value)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${type === t.value ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}>{t.label}</button>
          ))}
          <div className="ml-auto relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar..." className="rounded-lg border border-border bg-input pl-8 pr-3 py-2 text-sm w-64" />
          </div>
        </div>

        {list.isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Carregando arsenal...</div>
        ) : list.data?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">Nada por aqui ainda. <Link to="/auth" className="text-primary">Entre</Link> e comece a contribuir.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {list.data?.map((e) => (
              <Link key={e.id} to="/dicionario/$slug" params={{ slug: e.slug }} className="group rounded-xl border border-border bg-card p-4 transition hover:border-primary/50">
                <div className="flex items-center gap-2 mb-2 text-xs">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-mono">{TYPE_LABEL[e.type] ?? e.type}</span>
                  {e.language && <span className="text-muted-foreground font-mono">{e.language}</span>}
                </div>
                <h3 className="font-semibold group-hover:text-primary transition">{e.title}</h3>
                {e.summary && <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{e.summary}</p>}
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

const TYPE_LABEL: Record<string, string> = { erro: "🐛 Erro", conceito: "💡 Conceito", tema: "📚 Tema", linguagem: "🔤 Linguagem", ferramenta: "🛠️ Ferramenta" };
