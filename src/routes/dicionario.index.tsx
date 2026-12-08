import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BookMarked, Search, Zap } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { DICT_CATEGORIES, categoryLabel } from "@/lib/dictionary-categories";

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

const TYPES = [{ value: "", label: "Tudo" }, ...DICT_CATEGORIES] as const;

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

  // Categorias sem nenhum verbete somem da lista de filtros (não prometer seção vazia).
  const typeCounts = useQuery({
    queryKey: ["dictionary-type-counts"],
    queryFn: async () => {
      const { data } = await supabase.from("dictionary_entries").select("type").limit(5000);
      const counts = new Map<string, number>();
      for (const row of data ?? []) counts.set(row.type, (counts.get(row.type) ?? 0) + 1);
      return counts;
    },
  });
  const visibleTypes = TYPES.filter((t) => !t.value || (typeCounts.data?.get(t.value) ?? 0) > 0);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="max-w-5xl mx-auto px-6 py-10 space-y-6">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3"><BookMarked className="h-8 w-8 text-primary" /> Dicionário Global</h1>
          <p className="mt-2 text-muted-foreground">Todo erro, todo conceito, todo tema estudado no Arsenal fica aqui. Público, buscável, coletivo.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {visibleTypes.map((t) => (
            <button key={t.value} onClick={() => setType(t.value)} className={`rounded-full px-3 py-1.5 text-xs font-medium ${type === t.value ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}>{t.label}</button>
          ))}
          <div className="ml-auto relative">
            <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                // Buscar limpa o filtro de categoria: senão um termo fora da
                // categoria ativa parece não existir no dicionário.
                if (type) setType("");
              }}
              placeholder="Buscar..."
              aria-label="Buscar no dicionário"
              className="rounded-lg border border-border bg-input pl-8 pr-3 py-2 text-sm w-64"
            />
          </div>
        </div>

        {!list.isLoading && (
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {list.data?.length ?? 0} verbete(s)
            {(q || type) && (
              <>
                {" "}para o filtro atual ·{" "}
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setType("");
                  }}
                  className="font-medium text-primary underline underline-offset-2 decoration-primary/60"
                >
                  limpar busca e filtro
                </button>
              </>
            )}
          </p>
        )}

        {list.isLoading ? (
          <div className="text-center py-16 text-muted-foreground">Carregando arsenal...</div>
        ) : list.data?.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            {q ? (
              <>
                Nada encontrado para “{q}”. <Link to="/pesquisar" className="text-primary">Pesquise o tema</Link> para criar o verbete.
              </>
            ) : (
              <>
                Nada nesta categoria ainda. <Link to="/analisar" className="text-primary">Analise um código</Link> para alimentar o dicionário.
              </>
            )}
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {list.data?.map((e) => (
              <Link key={e.id} to="/dicionario/$slug" params={{ slug: e.slug }} className="group rounded-xl border border-border bg-card p-4 transition hover:border-primary/50">
                <div className="flex items-center gap-2 mb-2 text-xs">
                  <span className="rounded-full bg-secondary px-2 py-0.5 font-mono">{categoryLabel(e.type)}</span>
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

