import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CornerDownRight, Terminal } from "lucide-react";
import CodeBlock, { markdownCodeComponents } from "@/components/CodeBlock";
import { proseCompact } from "@/lib/prose";
import { SHOWCASE_EXAMPLES } from "@/lib/examples";

/**
 * Demonstração pública: entrada real → saída real, sem necessidade de conta.
 */
export function OutputShowcase({ compact = false }: { compact?: boolean }) {
  const [active, setActive] = useState(SHOWCASE_EXAMPLES[0].id);
  const example = SHOWCASE_EXAMPLES.find((e) => e.id === active) ?? SHOWCASE_EXAMPLES[0];

  return (
    <div className="rounded-2xl border border-border bg-card/60 p-4 sm:p-6 backdrop-blur">
      <div className="flex flex-wrap gap-2">
        {SHOWCASE_EXAMPLES.map((e) => (
          <button
            key={e.id}
            onClick={() => setActive(e.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              e.id === active
                ? "border-primary/60 bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:bg-secondary"
            }`}
          >
            {e.label}
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" /> Entrada do usuário
          </div>
          {example.input.note && (
            <p className="mt-2 text-xs text-muted-foreground">{example.input.note}</p>
          )}
          <CodeBlock
            code={example.input.code}
            language={example.input.language}
            filename={example.input.filename}
            showLineNumbers={example.input.language !== "text"}
          />
          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            {example.meta.map((m) => (
              <div key={m.label} className="rounded-lg border border-border bg-background/60 p-3">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.label}</div>
                <div className="mt-1 text-xs font-semibold">{m.value}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            <CornerDownRight className="h-3.5 w-3.5 text-primary" /> Saída real do Arsenal Tech
          </div>
          <div
            className={`mt-3 overflow-hidden rounded-xl border border-border bg-background/60 p-4 ${
              compact ? "max-h-[520px] overflow-y-auto" : ""
            }`}
          >
            <div className={proseCompact}>
              <ReactMarkdown components={markdownCodeComponents}>{example.output}</ReactMarkdown>
            </div>
          </div>
          <Link
            to={example.route}
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-primary underline underline-offset-2 decoration-primary/60"
          >
            Abrir {example.feature.toLowerCase()} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default OutputShowcase;
