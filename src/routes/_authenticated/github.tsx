import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Github, ExternalLink, Loader2, CheckCircle2, XCircle, ShieldCheck, KeyRound, Trash2, AlertTriangle, Lock, Eye } from "lucide-react";
import { saveGithubToken, getGithubStatus, disconnectGithub, createRepoAndPush, generateReadme } from "@/lib/github.functions";
import { handleFeatureError } from "@/lib/upgrade-prompt";

/** Versão da política de credenciais — se mudar, o usuário é avisado. */
const CREDENTIAL_POLICY_VERSION = "2026-07-29";
const POLICY_KEY = "arsenal:github-policy-version";

export const Route = createFileRoute("/_authenticated/github")({
  component: GithubPage,
  head: () => ({ meta: [{ title: "GitHub · Arsenal Tech" }, { name: "description", content: "Conecte seu token e publique repositórios direto do Arsenal." }] }),
});

const TOKEN_URL = "https://github.com/settings/tokens/new?scopes=repo&description=Arsenal%20Tech";
const MANAGE_URL = "https://github.com/settings/tokens";

function SecurityDisclosure() {
  const items: { icon: typeof Lock; title: string; body: React.ReactNode }[] = [
    {
      icon: KeyRound,
      title: "Escopo mínimo solicitado: apenas `repo`",
      body: "É o único escopo necessário para criar um repositório e enviar os arquivos que você escolher. Tokens com escopos extras (admin, delete_repo, workflow) são aceitos, mas avisamos — recomendamos gerar um token só com `repo`.",
    },
    {
      icon: Lock,
      title: "Como o token é armazenado",
      body: "O token é criptografado no servidor com AES-256-GCM antes de ir para o banco. A chave de criptografia fica só no ambiente do servidor, nunca no banco nem no navegador. A tabela de credenciais não é legível pelo aplicativo cliente — apenas pelas funções de servidor que executam a publicação.",
    },
    {
      icon: Eye,
      title: "O que acessamos e quando",
      body: "Somente quando você clica em publicar. Lemos seu login público (`GET /user`) para saber o dono do repositório e criamos o repositório e os commits com os arquivos listados na tela. Não listamos, lemos nem alteramos seus repositórios existentes.",
    },
    {
      icon: Trash2,
      title: "Retenção e revogação",
      body: (
        <>
          O token fica guardado até você desconectar — ao desconectar, o registro criptografado é apagado imediatamente do banco. Você também pode revogar a qualquer momento direto no GitHub em{" "}
          <a className="text-primary hover:underline" href={MANAGE_URL} target="_blank" rel="noreferrer">Settings → Developer settings → Tokens</a>, o que invalida o acesso na hora.
        </>
      ),
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-lg"><ShieldCheck className="h-5 w-5 text-success" /> Como sua credencial é tratada</h2>
      <p className="mt-1 text-sm text-muted-foreground">Leia antes de conectar. Nada aqui acontece sem sua ação explícita.</p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {items.map((it) => (
          <div key={it.title} className="flex gap-3">
            <it.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold leading-6">{it.title}</p>
              <p className="mt-1 text-sm leading-7 text-muted-foreground">{it.body}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 rounded-lg border border-border bg-secondary/40 p-4 text-sm leading-7 text-muted-foreground">
        <p className="font-semibold text-foreground">Fluxo de autorização (passo a passo)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          <li>Você gera um token pessoal no GitHub marcando <strong>apenas o escopo `repo`</strong>.</li>
          <li>Ao colar aqui, validamos o token no GitHub e lemos os escopos concedidos (cabeçalho `X-OAuth-Scopes`).</li>
          <li>Se faltar o escopo obrigatório, a conexão é recusada; se houver escopos além do necessário, você é avisado.</li>
          <li>O token é criptografado e guardado vinculado à sua conta; só funções de servidor autenticadas como você conseguem usá-lo.</li>
          <li>Você pode ver as permissões ativas, o último uso e desconectar a qualquer momento nesta página.</li>
        </ol>
      </div>
    </div>
  );
}

function GithubPage() {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ["gh-status"], queryFn: () => getGithubStatus() });
  const [policyChanged, setPolicyChanged] = useState(false);

  useEffect(() => {
    const seen = localStorage.getItem(POLICY_KEY);
    if (seen && seen !== CREDENTIAL_POLICY_VERSION) setPolicyChanged(true);
    localStorage.setItem(POLICY_KEY, CREDENTIAL_POLICY_VERSION);
  }, []);

  const [token, setToken] = useState("");
  const save = useMutation({
    mutationFn: () => saveGithubToken({ data: { token } }),
    onSuccess: (d) => { toast.success(`Conectado como @${d.username}`); setToken(""); qc.invalidateQueries({ queryKey: ["gh-status"] }); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Token inválido"),
  });

  const disc = useMutation({
    mutationFn: () => disconnectGithub(),
    onSuccess: () => { toast.success("Desconectado — credencial apagada do servidor"); qc.invalidateQueries({ queryKey: ["gh-status"] }); },
  });

  const s = status.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><Github className="h-7 w-7" /> GitHub</h1>
        <p className="mt-2 text-muted-foreground">Publique repositórios direto daqui — com escopo mínimo, token criptografado e revogação a qualquer momento.</p>
      </div>

      {policyChanged && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm leading-7">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
          <span>Nossa política de armazenamento de credenciais foi atualizada. Revise a seção “Como sua credencial é tratada” abaixo e, se preferir, reconecte com um token novo.</span>
        </div>
      )}

      <SecurityDisclosure />

      <div className="rounded-xl border border-border bg-card p-6">
        {s?.connected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-success" />
                <div>
                  <p className="font-semibold">Conectado como @{s.username}</p>
                  <p className="text-xs text-muted-foreground">
                    Token •••• {s.last4} · conectado em {new Date(s.connected_at).toLocaleDateString("pt-BR")} · último uso: {s.last_used_at ? new Date(s.last_used_at).toLocaleString("pt-BR") : "nunca"}
                  </p>
                </div>
              </div>
              <button onClick={() => disc.mutate()} disabled={disc.isPending} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary">
                Desconectar e apagar token
              </button>
            </div>

            <div className="rounded-lg border border-border bg-secondary/40 p-4">
              <p className="text-sm font-semibold">Permissões concedidas a este token</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(s.scopes ?? []).length === 0
                  ? <span className="text-sm text-muted-foreground">Token de granularidade fina (fine-grained) — as permissões são definidas no próprio GitHub.</span>
                  : s.scopes.map((sc) => (
                      <span key={sc} className="rounded-md bg-primary/15 px-2 py-1 font-mono text-xs text-primary">{sc}</span>
                    ))}
              </div>
              {(s.extra_scopes?.length ?? 0) > 0 && (
                <p className="mt-3 flex items-start gap-2 text-sm leading-7 text-warning">
                  <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
                  Este token tem permissões além do necessário ({s.extra_scopes.join(", ")}). Recomendamos revogá-lo e gerar outro apenas com `repo`.
                </p>
              )}
              <a href={MANAGE_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-primary hover:underline">
                Gerenciar ou revogar no GitHub <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <XCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Sem conexão</p>
                <p className="text-sm leading-7 text-muted-foreground mt-1">
                  Gere um <a className="text-primary hover:underline" href={TOKEN_URL} target="_blank" rel="noreferrer">token com o escopo mínimo <code className="font-mono">repo</code></a> (recomendamos validade de 30 dias) e cole abaixo. Recusamos tokens sem esse escopo e avisamos se houver permissões extras.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <input type="password" value={token} onChange={(e) => setToken(e.target.value)} placeholder="ghp_..." className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono" />
              <button onClick={() => save.mutate()} disabled={!token || save.isPending} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
                {save.isPending ? "Validando..." : "Conectar com segurança"}
              </button>
            </div>
          </div>
        )}
      </div>

      {s?.connected && <PublishForm />}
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

