import { useState } from "react";
import { Link } from "@tanstack/react-router";
import JSZip from "jszip";
import { toast } from "sonner";
import { FileCode2, Download, Check, Undo2, Github, FolderTree, Sparkles } from "lucide-react";
import CodeEditor from "@/components/CodeEditor";

export interface WorkspaceFile {
  path: string;
  content: string;
}

export interface Suggestion {
  title: string;
  original: string;
  improved: string;
  explanation?: string;
}

function langOf(path: string) {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "typescript", tsx: "typescript", js: "javascript", jsx: "javascript", mjs: "javascript", cjs: "javascript",
    py: "python", rb: "ruby", php: "php", go: "go", rs: "rust", java: "java", kt: "kotlin", swift: "swift",
    c: "c", cc: "cpp", cpp: "cpp", h: "cpp", hpp: "cpp", cs: "csharp", sql: "sql", sh: "shell", bash: "shell",
    html: "html", css: "css", scss: "scss", json: "json", yaml: "yaml", yml: "yaml", md: "markdown", vue: "html",
  };
  return map[ext] ?? "plaintext";
}

function normalize(s: string) {
  return s.replace(/\r\n/g, "\n").trim();
}

export default function CodeWorkspace({
  initialFiles,
  suggestions,
}: {
  initialFiles: WorkspaceFile[];
  suggestions: Suggestion[];
}) {
  const [files, setFiles] = useState<WorkspaceFile[]>(initialFiles);
  const [active, setActive] = useState(0);
  const [applied, setApplied] = useState<Record<number, { path: string; before: string }>>({});

  const current = files[active];

  function updateContent(path: string, content: string) {
    setFiles((prev) => prev.map((f) => (f.path === path ? { ...f, content } : f)));
  }

  function applySuggestion(i: number) {
    const s = suggestions[i];
    const target = files.find((f) => normalize(f.content).includes(normalize(s.original)));
    if (!target) {
      toast.error("Não encontrei esse trecho nos arquivos carregados. Edite manualmente no editor.");
      return;
    }
    const before = target.content;
    const nc = normalize(target.content).replace(normalize(s.original), normalize(s.improved));
    updateContent(target.path, nc);
    setApplied((p) => ({ ...p, [i]: { path: target.path, before } }));
    setActive(files.findIndex((f) => f.path === target.path));
    toast.success(`Correção aplicada em ${target.path}`);
  }

  function undoSuggestion(i: number) {
    const rec = applied[i];
    if (!rec) return;
    updateContent(rec.path, rec.before);
    setApplied((p) => {
      const n = { ...p };
      delete n[i];
      return n;
    });
    toast.success("Correção revertida");
  }

  async function downloadZip() {
    const zip = new JSZip();
    files.forEach((f) => zip.file(f.path, f.content));
    const blob = await zip.generateAsync({ type: "blob" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "arsenal-tech-codigo-corrigido.zip";
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Download iniciado");
  }

  function downloadFile() {
    if (!current) return;
    const blob = new Blob([current.content], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = current.path.split("/").pop() || "arquivo.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  const appliedCount = Object.keys(applied).length;

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FolderTree className="h-4 w-4 text-primary" />
        <h3 className="font-semibold">Workspace do código</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-mono">{files.length} arquivos</span>
        {appliedCount > 0 && (
          <span className="rounded-full bg-success/15 text-success px-2 py-0.5 text-xs font-mono">
            {appliedCount} correções aplicadas
          </span>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <button onClick={downloadFile} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">
            <Download className="h-3.5 w-3.5" /> Baixar arquivo
          </button>
          <button onClick={downloadZip} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90">
            <Download className="h-3.5 w-3.5" /> Baixar .zip corrigido
          </button>
          <Link
            to="/github"
            title="Abre a integração com o GitHub — conecte um token lá antes de publicar"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary"
          >
            <Github className="h-3.5 w-3.5" /> Publicar no GitHub
          </Link>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <div className="rounded-lg border border-border bg-input/30 p-2 max-h-[420px] overflow-auto">
          {files.map((f, i) => (
            <button
              key={f.path}
              onClick={() => setActive(i)}
              className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-mono ${i === active ? "bg-primary/15 text-primary" : "hover:bg-secondary text-muted-foreground"}`}
            >
              <FileCode2 className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{f.path}</span>
            </button>
          ))}
        </div>

        <div className="rounded-lg border border-border overflow-hidden">
          {current && (
            <>
              <div className="border-b border-border bg-input/40 px-3 py-2 font-mono text-xs text-muted-foreground">{current.path}</div>
              <CodeEditor
                value={current.content}
                onChange={(v) => updateContent(current.path, v)}
                language={langOf(current.path)}
                height="420px"
              />
            </>
          )}
        </div>
      </div>

      {suggestions.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <h4 className="text-sm font-semibold">Aplicação seletiva das correções</h4>
          </div>
          <ul className="space-y-2">
            {suggestions.map((s, i) => (
              <li key={i} className="flex items-center gap-3 rounded-lg border border-border bg-input/30 px-3 py-2">
                <span className="flex-1 text-sm">{s.title}</span>
                {applied[i] ? (
                  <button onClick={() => undoSuggestion(i)} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-secondary">
                    <Undo2 className="h-3.5 w-3.5" /> Desfazer
                  </button>
                ) : (
                  <button onClick={() => applySuggestion(i)} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">
                    <Check className="h-3.5 w-3.5" /> Aplicar
                  </button>
                )}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Nada é alterado no seu computador nem no GitHub automaticamente: as mudanças ficam neste workspace até você baixar o .zip ou publicar no repositório.
          </p>
        </div>
      )}
    </div>
  );
}
