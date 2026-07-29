import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import { Search, Loader2, BookMarked } from "lucide-react";
import { researchTopic, type ResearchResult } from "@/lib/ai.functions";
import { markdownCodeComponents } from "@/components/CodeBlock";
import { handleFeatureError } from "@/lib/upgrade-prompt";


export const Route = createFileRoute("/_authenticated/pesquisar")({
  component: Pesquisar,
  head: () => ({ meta: [{ title: "Pesquisar · Arsenal Tech" }, { name: "description", content: "Pesquise qualquer tema e receba um estudo direto. Vai para o dicionário global." }] }),
});

function Pesquisar() {
  const [topic, setTopic] = useState("");
  const [result, setResult] = useState<ResearchResult | null>(null);
  const qc = useQueryClient();

  const research = useMutation({
    mutationFn: () => researchTopic({ data: { topic } }),
    onSuccess: (r) => { setResult(r); qc.invalidateQueries({ queryKey: ["dictionary"] }); toast.success("Estudo pronto e salvo no dicionário global!"); },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><Search className="h-7 w-7 text-primary" /> Pesquisar</h1>
        <p className="mt-2 text-muted-foreground">Digite um tema. Geramos um estudo direto e ele fica disponível para toda a comunidade no dicionário global.</p>
      </div>

      <form onSubmit={(e) => { e.preventDefault(); if (topic) research.mutate(); }} className="flex gap-2">
        <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ex: React Server Components, Row Level Security, useEffect cleanup..." className="flex-1 rounded-lg border border-border bg-input px-4 py-3 text-sm" />
        <button type="submit" disabled={!topic || research.isPending} className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {research.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Estudar"}
        </button>
      </form>

      {result && (
        <article className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="border-b border-border bg-secondary/30 px-6 py-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-2xl font-bold tracking-tight">{result.title}</h2>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">{result.summary}</p>
              </div>
              <Link to="/dicionario/$slug" params={{ slug: result.slug }} className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs text-primary hover:bg-secondary">
                <BookMarked className="h-3.5 w-3.5" /> Ver no dicionário
              </Link>
            </div>
            {result.tags?.length ? (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {result.tags.map((t) => (
                  <span key={t} className="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground">#{t}</span>
                ))}
              </div>
            ) : null}
          </header>

          <div
            className="prose prose-invert max-w-none px-6 py-6
              prose-headings:scroll-mt-20 prose-headings:font-semibold prose-headings:tracking-tight
              prose-h2:mt-10 prose-h2:mb-3 prose-h2:text-xl prose-h2:border-b prose-h2:border-border prose-h2:pb-2
              prose-h3:mt-6 prose-h3:mb-2 prose-h3:text-base prose-h3:text-primary
              prose-p:my-4 prose-p:leading-7 prose-p:text-[0.95rem]
              prose-li:my-1.5 prose-li:leading-7 prose-ul:my-4 prose-ol:my-4
              prose-strong:text-foreground
              prose-a:text-primary prose-a:no-underline hover:prose-a:underline
              prose-blockquote:border-l-primary/60 prose-blockquote:not-italic prose-blockquote:text-muted-foreground
              prose-hr:border-border first:prose-h2:mt-0"
          >
            <ReactMarkdown components={markdownCodeComponents as never}>{result.content}</ReactMarkdown>
          </div>
        </article>
      )}

    </div>
  );
}
