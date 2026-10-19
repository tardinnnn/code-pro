import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import ReactMarkdown from "react-markdown";
import { Zap } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { markdownCodeComponents } from "@/components/CodeBlock";
import { proseArticle } from "@/lib/prose";

export const Route = createFileRoute("/dicionario/$slug")({
  loader: async ({ params }) => {
    const { data, error } = await supabase
      .from("dictionary_entries")
      .select("*")
      .eq("slug", params.slug)
      .maybeSingle();
    if (error || !data) throw notFound();
    return { entry: data };
  },
  component: Detail,
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.entry.title} · Dicionário Arsenal Tech` },
          { name: "description", content: loaderData.entry.summary ?? loaderData.entry.title },
          { property: "og:title", content: loaderData.entry.title },
          { property: "og:description", content: loaderData.entry.summary ?? "" },
        ]
      : [{ title: "Dicionário · Arsenal Tech" }],
  }),
  notFoundComponent: () => (
    <div className="min-h-screen grid place-items-center px-4">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Entrada não encontrada</h1>
        <Link to="/dicionario" className="mt-4 inline-block text-primary">← Voltar ao dicionário</Link>
      </div>
    </div>
  ),
  errorComponent: ({ error }) => <div className="p-8">Erro: {(error as Error).message}</div>,
});

function Detail() {
  const { entry } = Route.useLoaderData();
  return (
    <div className="min-h-screen">
      <PublicHeader
        right={
          <Link to="/dicionario" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <Zap className="h-4 w-4" /> Dicionário
          </Link>
        }
      />
      <main className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-3 text-xs">
            <span className="rounded-full bg-primary/15 text-primary px-2.5 py-0.5 font-mono">{entry.type}</span>
            {entry.language && <span className="rounded-full bg-secondary px-2.5 py-0.5 font-mono">{entry.language}</span>}
          </div>
          <h1 className="text-4xl font-bold">{entry.title}</h1>
          {entry.tags?.length ? (
            <div className="flex flex-wrap gap-1.5 mt-3">
              {entry.tags.map((t: string) => <span key={t} className="rounded-full border border-border px-2 py-0.5 text-[11px]">#{t}</span>)}
            </div>
          ) : null}
        </div>
        <article className={proseArticle}>
          <ReactMarkdown components={markdownCodeComponents as never}>{entry.content}</ReactMarkdown>
        </article>
      </main>
    </div>
  );
}
