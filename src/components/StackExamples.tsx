import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { AlertTriangle, CornerDownRight, FileCode2, ListChecks, Terminal } from "lucide-react";
import CodeBlock, { markdownCodeComponents } from "@/components/CodeBlock";
import { proseCompact } from "@/lib/prose";
import { STACK_EXAMPLES, type Severity } from "@/lib/stack-examples";

const SEVERITY_STYLE: Record<Severity, string> = {
  "crítico": "border-destructive/50 bg-destructive/10 text-destructive",
  alto: "border-orange-500/50 bg-orange-500/10 text-orange-500",
  "médio": "border-yellow-500/50 bg-yellow-500/10 text-yellow-600",
  baixo: "border-border bg-secondary text-muted-foreground",
};

/**
 * Casos reproduzíveis por stack: entrada completa (todos os arquivos),
 * achados verificáveis com arquivo/linha e a saída integral da plataforma.
 */
export function StackExamples() {
  const [active, setActive] = useState(STACK_EXAMPLES[0].id);
  const [openFile, setOpenFile] = useState(0);
  const example = STACK_EXAMPLES.find((e) => e.id === active) ?? STACK_EXAMPLES[0];

  return (
    <div className="rounded-2xl border border-border bg-card/60 p-4 backdrop-blur sm:p-6">
      <div className="flex flex-wrap gap-2">
        {STACK_EXAMPLES.map((e) => (
          <button
            key={e.id}
            onClick={() => {
              setActive(e.id);
              setOpenFile(0);
            }}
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

      <div className="mt-5 rounded-xl border border-border bg-background/60 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-primary">{example.stack}</span>
          {example.areas.map((a) => (
            <span key={a} className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
              {a}
            </span>
          ))}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{example.summary}</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {example.meta.map((m) => (
            <div key={m.label} className="rounded-lg border border-border bg-card p-3">
              <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.label}</div>
              <div className="mt-1 text-xs font-semibold">{m.value}</div>
            </div>
          ))}
        </div>
        <div className="mt-4">
          <div className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground">Como reproduzir</div>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            {example.reproduce.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ol>
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wide text-muted-foreground">
            <Terminal className="h-3.5 w-3.5" /> Entrada completa ({example.files.length} arquivos)
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {example.files.map((f, i) => (
              <button
                key={f.filename}
                onClick={() => setOpenFile(i)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[11px] transition ${
                  i === openFile
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-secondary"
                }`}
              >
                <FileCode2 className="h-3 w-3" />
                {f.filename}
              </button>
            ))}
          </div>
          <CodeBlock
            code={example.files[openFile]?.code ?? ""}
            language={example.files[openFile]?.language ?? "text"}
            filename={example.files[openFile]?.filename}
            showLineNumbers
          />

          <div className="mt-5 flex items-center gap-2 font-mono text-xs uppercase tracking-wide text-muted-foreground">
            <ListChecks className="h-3.5 w-3.5" /> Achados verificáveis
          </div>
          <div className="mt-3 space-y-2">
            {example.findings.map((f) => (
              <div key={f.id} className="rounded-lg border border-border bg-background/60 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${SEVERITY_STYLE[f.severity]}`}
                  >
                    {f.severity}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide text-muted-foreground">{f.category}</span>
                  <span className="font-mono text-[11px] text-primary">{f.location}</span>
                </div>
                <div className="mt-2 text-sm font-semibold">{f.title}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  <strong className="text-foreground">Evidência:</strong> {f.evidence}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  <strong className="text-foreground">Correção:</strong> {f.fix}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wide text-muted-foreground">
            <CornerDownRight className="h-3.5 w-3.5 text-primary" /> Saída completa do Raio-X
          </div>
          <div className="mt-3 overflow-hidden rounded-xl border border-border bg-background/60 p-4">
            <div className={proseCompact}>
              <ReactMarkdown components={markdownCodeComponents}>{example.output}</ReactMarkdown>
            </div>
          </div>
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            <span>
              Saída reproduzida na íntegra, sem cortes. Cada caso inclui uma seção do que{" "}
              <strong className="text-foreground">não foi verificado</strong>, porque a análise é estática e não executa
              o projeto.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default StackExamples;
