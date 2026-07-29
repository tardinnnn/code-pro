import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Github, ExternalLink, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { saveGithubToken, getGithubStatus, disconnectGithub, createRepoAndPush, generateReadme } from "@/lib/github.functions";
import { handleFeatureError } from "@/lib/upgrade-prompt";

export const Route = createFileRoute("/_authenticated/github")({
  component: GithubPage,
  head: () => ({ meta: [{ title: "GitHub · Arsenal Tech" }, { name: "description", content: "Conecte seu token e publique repositórios direto do Arsenal." }] }),
});

function GithubPage() {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ["gh-status"], queryFn: () => getGithubStatus() });

  const [token, setToken] = useState("");
  const save = useMutation({
    mutationFn: () => saveGithubToken({ data: { token } }),
    onSuccess: (d) => { toast.success(`Conectado como @${d.username}`); setToken(""); qc.invalidateQueries({ queryKey: ["gh-status"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Token inválido"),
  });

  const disc = useMutation({
    mutationFn: () => disconnectGithub(),
    onSuccess: () => { toast.success("Desconectado"); qc.invalidateQueries({ queryKey: ["gh-status"] }); },
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><Github className="h-7 w-7" /> GitHub</h1>
        <p className="mt-2 text-muted-foreground">Conecte um Personal Access Token (PAT) para publicar repositórios direto daqui.</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        {status.data?.connected ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-6 w-6 text-success" />
              <div>
                <p className="font-semibold">Conectado como @{status.data.username}</p>
                <p className="text-xs text-muted-foreground">Token salvo no seu perfil.</p>
              </div>
            </div>
            <button onClick={() => disc.mutate()} disabled={disc.isPending} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary">
              Desconectar
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Sem conexão</p>
                <p className="text-sm text-muted-foreground mt-1">Gere um <a className="text-primary hover:underline" href="https://github.com/settings/tokens/new?scopes=repo&description=Arsenal%20Tech" target="_blank" rel="noreferrer">token clássico com escopo <code className="font-mono">repo</code></a> e cole abaixo. O token fica apenas no seu perfil privado.</p>
              </div>
            </div>
            <div className="flex gap-2">
              <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ghp_..." className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono" />
              <button onClick={() => save.mutate()} disabled={!token || save.isPending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                {save.isPending ? "Validando..." : "Conectar"}
              </button>
            </div>
          </div>
        )}
      </div>

      {status.data?.connected && <PublishForm />}
    </div>
  );
}

function PublishForm() {
  const [repoName, setRepoName] = useState("");
  const [desc, setDesc] = useState("");
  const [isPrivate, setPrivate] = useState(false);
  const [license, setLicense] = useState<"mit" | "apache-2.0" | "gpl-3.0" | "unlicense" | "none">("mit");
  const [files, setFiles] = useState<{ path: string; content: string }[]>([{ path: "src/main.ts", content: "// hello\n" }]);
  const [commitMsg, setCommitMsg] = useState("feat: primeiro commit via Arsenal Tech");
  const [readmeContent, setReadmeContent] = useState<string | null>(null);

  const genDocs = useMutation({
    mutationFn: () => generateReadme({ data: { project_name: repoName || "meu-projeto", description: desc, code_samples: files.slice(0, 10) } }),
    onSuccess: (d) => {
      setReadmeContent(d.readme);
      setFiles((prev) => {
        const withoutReadme = prev.filter((f) => f.path !== "README.md" && f.path !== ".gitignore");
        return [{ path: "README.md", content: d.readme }, { path: ".gitignore", content: d.gitignore }, ...withoutReadme];
      });
      toast.success(`Docs geradas. Licença recomendada: ${d.license_recommendation.license}`);
    },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  const push = useMutation({
    mutationFn: () => createRepoAndPush({ data: { repo_name: repoName, description: desc, private: isPrivate, license, files, commit_message: commitMsg } }),
    onSuccess: (d) => { toast.success(`Publicado! ${d.full_name}`); window.open(d.url, "_blank"); },
    onError: (e) => handleFeatureError(e, "Falha ao publicar"),
  });

  function addFile() { setFiles((f) => [...f, { path: "", content: "" }]); }
  function updateFile(i: number, k: "path" | "content", v: string) {
    setFiles((f) => f.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));
  }
  function removeFile(i: number) { setFiles((f) => f.filter((_, idx) => idx !== i)); }

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-4">
      <h2 className="font-semibold text-lg">Publicar novo repositório</h2>
      <div className="grid gap-3 md:grid-cols-2">
        <input value={repoName} onChange={(e) => setRepoName(e.target.value)} placeholder="nome-do-repo" className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono" />
        <select value={license} onChange={(e) => setLicense(e.target.value as never)} className="rounded-lg border border-border bg-input px-3 py-2 text-sm">
          <option value="mit">MIT (permissiva, mais popular)</option>
          <option value="apache-2.0">Apache-2.0 (permissiva + patentes)</option>
          <option value="gpl-3.0">GPL-3.0 (copyleft)</option>
          <option value="unlicense">Unlicense (domínio público)</option>
          <option value="none">Sem licença</option>
        </select>
      </div>
      <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Descrição curta" className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm" />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} />Repositório privado</label>

      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Arquivos ({files.length})</span>
          <div className="flex gap-2">
            <button onClick={() => genDocs.mutate()} disabled={genDocs.isPending} className="rounded-md border border-border px-3 py-1 text-xs hover:bg-secondary">
              {genDocs.isPending ? "Gerando..." : "🤖 Gerar README + .gitignore + licença"}
            </button>
            <button onClick={addFile} className="rounded-md bg-primary/20 text-primary px-3 py-1 text-xs">+ arquivo</button>
          </div>
        </div>
        <div className="space-y-2 max-h-96 overflow-auto">
          {files.map((f, i) => (
            <div key={i} className="rounded-lg border border-border bg-input">
              <div className="flex items-center gap-2 border-b border-border px-2 py-1">
                <input value={f.path} onChange={(e) => updateFile(i, "path", e.target.value)} placeholder="caminho/do/arquivo.ts" className="flex-1 bg-transparent px-1 py-0.5 text-xs font-mono outline-none" />
                <button onClick={() => removeFile(i)} className="text-xs text-destructive">×</button>
              </div>
              <textarea value={f.content} onChange={(e) => updateFile(i, "content", e.target.value)} rows={3} className="w-full bg-transparent p-2 text-xs font-mono outline-none" />
            </div>
          ))}
        </div>
      </div>

      <input value={commitMsg} onChange={(e) => setCommitMsg(e.target.value)} className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono" />

      <button onClick={() => push.mutate()} disabled={!repoName || push.isPending} className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
        {push.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Publicando...</> : <><ExternalLink className="h-4 w-4" /> Criar repositório e enviar</>}
      </button>

      {readmeContent && (
        <details className="rounded-lg border border-border p-3">
          <summary className="cursor-pointer text-sm font-medium">Prévia do README gerado</summary>
          <pre className="mt-3 max-h-96 overflow-auto text-xs font-mono whitespace-pre-wrap">{readmeContent}</pre>
        </details>
      )}
    </div>
  );
}

