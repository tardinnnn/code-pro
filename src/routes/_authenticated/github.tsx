import { MoreInfo } from "@/components/MoreInfo";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Github,
  ExternalLink,
  Loader2,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  KeyRound,
  Trash2,
  AlertTriangle,
  Lock,
  Eye,
  GitBranch,
  GitCommit,
  GitPullRequest,
  History,
  RefreshCcw,
  FilePlus,
  FileEdit,
  FileCheck,
  ArrowRight,
} from "lucide-react";
import {
  saveGithubToken,
  getGithubStatus,
  disconnectGithub,
  publishToRepo,
  generateReadme,
  getRepoInfo,
  previewPublishDiff,
  listRepoBranches,
  listRepoCommits,
} from "@/lib/github.functions";

import { handleFeatureError } from "@/lib/upgrade-prompt";

/** Versão da política de credenciais — se mudar, o usuário é avisado. */
const CREDENTIAL_POLICY_VERSION = "2026-07-29";
const POLICY_KEY = "arsenal:github-policy-version";

export const Route = createFileRoute("/_authenticated/github")({
  component: GithubPage,
  head: () => ({
    meta: [
      { title: "GitHub · Arsenal Tech" },
      { name: "description", content: "Conecte seu token e publique repositórios direto do Arsenal." },
    ],
  }),
});

const TOKEN_URL = "https://github.com/settings/tokens/new?scopes=repo&description=Arsenal%20Tech";
const FINE_GRAINED_URL = "https://github.com/settings/personal-access-tokens/new";
const MANAGE_URL = "https://github.com/settings/tokens";

/** Ficha objetiva mostrada antes de qualquer campo de token. */
function CredentialSpecSheet() {
  const rows: [string, React.ReactNode][] = [
    [
      "Escopos exigidos",
      <>
        Clássico: apenas <code className="font-mono">repo</code>. Fine-grained: <strong>Contents: Read and write</strong>,{" "}
        <strong>Metadata: Read</strong> e, para abrir Pull Requests, <strong>Pull requests: Read and write</strong> — somente nos
        repositórios que você selecionar. Não pedimos <code className="font-mono">admin</code>,{" "}
        <code className="font-mono">delete_repo</code>, <code className="font-mono">workflow</code> nem acesso a organizações.
      </>,
    ],
    [
      "Armazenamento",
      "Guardado apenas no servidor, na tabela github_credentials, vinculado à sessão pessoal deste serviço. Nunca fica em cookie, localStorage ou em qualquer resposta enviada ao navegador — a interface só recebe os 4 últimos caracteres.",
    ],
    [
      "Criptografia",
      "AES-256-GCM (cifra autenticada) aplicada antes da gravação. A chave existe só como variável de ambiente do servidor; quem lê o banco vê apenas texto cifrado. O token é decifrado em memória, no instante da publicação, e descartado em seguida.",
    ],
    [
      "Quem consegue usar",
      "Somente funções de servidor executadas na sessão pessoal deste serviço. Não há endpoint que devolva o token. Como não há contas individuais neste endereço, quem tiver acesso a ele pode usar a conexão enquanto ela existir — desconecte ao terminar.",
    ],
    [
      "Revogação",
      <>
        Dois caminhos independentes: <strong>“Desconectar e apagar token”</strong> nesta página (apaga o registro cifrado na hora) ou{" "}
        <a className="text-primary underline underline-offset-2 decoration-primary/60" href={MANAGE_URL} target="_blank" rel="noreferrer">
          revogar no próprio GitHub
        </a>
        , o que invalida o acesso mesmo que algo tenha ficado salvo.
      </>,
    ],
    [
      "Retenção",
      "Enquanto a conexão existir. Ao desconectar, o registro é deletado imediatamente (não há cópia em backup lógico do app). Revogar o token no GitHub também invalida o acesso na hora.",
    ],
    [
      "Compartilhamento neste endereço",
      "Implantação pessoal sem login: a credencial fica vinculada ao serviço, não a uma conta individual sua. Não conecte um token ao usar um endereço compartilhado com outras pessoas; ao terminar, clique em “Desconectar e apagar token” — reconectar depois leva menos de um minuto.",
    ],
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-lg">
        <ShieldCheck className="h-5 w-5 text-success" /> Segurança do token — leia antes de conectar
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Escopos exigidos, armazenamento, criptografia, revogação e retenção, sem letra miúda.
      </p>

      <dl className="mt-5 divide-y divide-border overflow-hidden rounded-lg border border-border">
        {rows.map(([term, def]) => (
          <div key={term} className="grid gap-1 bg-secondary/30 p-4 md:grid-cols-[220px_1fr] md:gap-6">
            <dt className="font-semibold leading-7">{term}</dt>
            <dd className="text-sm leading-7 text-muted-foreground">{def}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex items-start gap-3 rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm leading-7">
        <KeyRound className="mt-1 h-4 w-4 shrink-0 text-primary" />
        <span>
          <strong className="text-foreground">Recomendação: use um token fine-grained.</strong> Ele permite escolher{" "}
          <em>repositórios específicos</em> e permissões granulares (Contents + Metadata + Pull requests), além de ter validade
          obrigatória — bem menos exposição que o escopo clássico <code className="font-mono">repo</code>, que alcança todos os seus
          repositórios.{" "}
          <a className="text-primary underline underline-offset-2 decoration-primary/60" href={FINE_GRAINED_URL} target="_blank" rel="noreferrer">
            Gerar token fine-grained <ExternalLink className="inline h-3.5 w-3.5" />
          </a>
          . Estamos avaliando um GitHub App oficial (instalação por repositório, sem token colado e com revogação pelo próprio
          GitHub) como próximo passo — até lá, o token fine-grained é a opção mais segura suportada.
        </span>
      </div>
    </div>
  );
}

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
      body: "Somente quando você clica em publicar. Para repositórios novos, criamos o repo e fazemos o primeiro commit. Para repositórios existentes, lemos a árvore de arquivos (apenas metadados/SHA) para calcular o diff e só criamos o commit quando você confirmar.",
    },
    {
      icon: Trash2,
      title: "Retenção e revogação",
      body: (
        <>
          O token fica guardado até você desconectar — ao desconectar, o registro criptografado é apagado imediatamente do banco. Você também pode revogar a qualquer momento direto no GitHub em{" "}
          <a className="text-primary underline underline-offset-2 decoration-primary/60" href={MANAGE_URL} target="_blank" rel="noreferrer">
            Settings → Developer settings → Tokens
          </a>
          , o que invalida o acesso na hora.
        </>
      ),
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-lg">
        <ShieldCheck className="h-5 w-5 text-success" /> Como sua credencial é tratada
      </h2>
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
          <li>
            Você gera um token pessoal no GitHub marcando <strong>apenas o escopo `repo`</strong>.
          </li>
          <li>Ao colar aqui, validamos o token no GitHub e lemos os escopos concedidos (cabeçalho `X-OAuth-Scopes`).</li>
          <li>Se faltar o escopo obrigatório, a conexão é recusada; se houver escopos além do necessário, você é avisado.</li>
          <li>O token é criptografado e guardado vinculado à sessão pessoal do serviço; só funções de servidor o utilizam, sem devolvê-lo ao navegador.</li>
          <li>Você pode ver as permissões ativas, o último uso e desconectar a qualquer momento nesta página.</li>
        </ol>
      </div>
    </div>
  );
}

function FlowDisclosure() {
  const steps: { icon: typeof GitBranch; title: string; body: React.ReactNode }[] = [
    {
      icon: GitBranch,
      title: "1. Escolha o destino",
      body: "Novo repositório: criamos um repo vazio, inicializamos com README/licença e fazemos o primeiro commit. Repositório existente: você informa owner/repo e nós lemos a árvore atual para calcular o diff.",
    },
    {
      icon: FilePlus,
      title: "2. Defina os arquivos",
      body: "Escolha quais arquivos serão enviados. Você pode escrever manualmente, colar de outra ferramenta ou usar a IA para gerar README, .gitignore e sugestão de licença.",
    },
    {
      icon: Eye,
      title: "3. Revise o diff (repos existentes)",
      body: "Antes de alterar qualquer histórico, mostramos quais arquivos serão adicionados, substituídos ou mantidos inalterados. Assim você sabe exatamente o que vai mudar.",
    },
    {
      icon: GitCommit,
      title: "4. Criamos um commit novo",
      body: "Para cada publicação geramos um commit novo com a mensagem que você escreveu. Nunca fazemos force-push: o commit sempre aponta para o ancestral correto da branch.",
    },
    {
      icon: GitPullRequest,
      title: "5. Push direto ou Pull Request",
      body: "No modo direto a branch é atualizada imediatamente. No modo Pull Request criamos uma branch separada (ex.: arsenal-tech-update-123) e abrimos um PR para você revisar, rodar CI e fazer merge.",
    },
    {
      icon: RefreshCcw,
      title: "6. Conflitos e rollback",
      body: "Não resolvemos conflitos automaticamente. Se o repo mudou entre o preview e a publicação, o GitHub pode recusar o push — use Pull Request para ter uma janela de revisão. O rollback é feito no próprio GitHub: reverta o commit ou feche o PR.",
    },
  ];

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-lg">
        <History className="h-5 w-5 text-primary" /> Fluxo de publicação no GitHub
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">Entenda o que acontece no histórico antes de confirmar qualquer alteração.</p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {steps.map((it) => (
          <div key={it.title} className="flex gap-3 rounded-lg border border-border bg-secondary/40 p-4">
            <it.icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
            <div>
              <p className="font-semibold leading-6">{it.title}</p>
              <p className="mt-1 text-sm leading-7 text-muted-foreground">{it.body}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 rounded-lg border border-border bg-secondary/40 p-4 text-sm leading-7 text-muted-foreground">
        <p className="font-semibold text-foreground">Resumo do comportamento</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            <strong>Repositório novo:</strong> criamos o repo, adicionamos um README inicial (se solicitado) e enviamos os arquivos em um único commit.
          </li>
          <li>
            <strong>Repositório existente:</strong> o diff preview mostra arquivos novos, modificados e inalterados. Arquivos modificados <strong>substituem</strong> o conteúdo antigo — não fazemos merge de linhas.
          </li>
          <li>
            <strong>Pull Request:</strong> nunca toca na branch principal. A publicação cria uma branch temporária e abre um PR para revisão humana.
          </li>
          <li>
            <strong>Rollback:</strong> no GitHub, clique em “Revert” no commit ou feche o PR. O Arsenal não guarda o histórico além do que está no GitHub.
          </li>
        </ul>
      </div>
    </div>
  );
}

/** Matriz do que o fluxo cobre — cenário a cenário, com a permissão exigida. */
function CapabilityMatrix() {
  const rows: Array<{ cenario: string; suportado: "sim" | "parcial" | "nao"; como: string; permissao: string }> = [
    {
      cenario: "Criar repositório novo (público ou privado)",
      suportado: "sim",
      como: "Escolha “Novo repositório”, marque ou não “privado”, selecione licença e envie o primeiro commit.",
      permissao: "Administration: Read & write (fine-grained) ou escopo repo",
    },
    {
      cenario: "Publicar em repositório já existente",
      suportado: "sim",
      como: "Escolha “Repositório existente”, informe owner/repo — validamos existência, visibilidade e suas permissões antes de qualquer escrita.",
      permissao: "Contents: Read & write",
    },
    {
      cenario: "Escolher a branch alvo",
      suportado: "sim",
      como: "Listamos todas as branches do repo; a padrão vem pré-selecionada e branches protegidas são sinalizadas.",
      permissao: "Contents: Read & write",
    },
    {
      cenario: "Commits posteriores (2º, 3º, N-ésimo envio)",
      suportado: "sim",
      como: "Cada publicação cria um commit novo sobre o HEAD atual da branch, preservando todo o histórico anterior. Não há limite de envios.",
      permissao: "Contents: Read & write",
    },
    {
      cenario: "Histórico de commits visível aqui",
      suportado: "sim",
      como: "Após informar repo e branch, mostramos os 10 commits mais recentes com autor, data e link para o GitHub.",
      permissao: "Contents: Read",
    },
    {
      cenario: "Abrir Pull Request em vez de push direto",
      suportado: "sim",
      como: "Criamos uma branch temporária a partir da branch alvo e abrimos o PR com título igual à mensagem de commit.",
      permissao: "Contents: Read & write + Pull requests: Read & write",
    },
    {
      cenario: "Atualizar arquivos existentes",
      suportado: "sim",
      como: "O diff preview compara SHA de blob local x remoto e marca cada arquivo como novo, modificado ou inalterado antes de publicar.",
      permissao: "Contents: Read & write",
    },
    {
      cenario: "Merge automático de conflitos linha a linha",
      suportado: "nao",
      como: "Arquivo modificado é substituído inteiro. Se outra pessoa alterou o mesmo arquivo, use Pull Request e resolva o conflito no GitHub.",
      permissao: "—",
    },
    {
      cenario: "Sincronizar do GitHub para o Arsenal (pull/clone)",
      suportado: "parcial",
      como: "Lemos metadados, branches, histórico e árvore de arquivos para o diff, mas não importamos o repo inteiro para editar aqui.",
      permissao: "Contents: Read",
    },
    {
      cenario: "Push forçado, reescrita de histórico, deletar branch",
      suportado: "nao",
      como: "Bloqueado por decisão de segurança: nunca fazemos force-push nem apagamos referências.",
      permissao: "—",
    },
  ];

  const badge = {
    sim: "bg-success/15 text-success",
    parcial: "bg-warning/15 text-warning",
    nao: "bg-destructive/15 text-destructive",
  } as const;
  const label = { sim: "Suportado", parcial: "Parcial", nao: "Não faz" } as const;

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <h2 className="flex items-center gap-2 font-semibold text-lg">
        <GitBranch className="h-5 w-5 text-primary" /> Matriz de capacidades do fluxo
      </h2>
      <p className="mt-1 text-sm leading-7 text-muted-foreground">
        Cenário a cenário: o que a integração faz, o que não faz e qual permissão do token é exigida em cada caso.
      </p>
      <div className="mt-5 overflow-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Cenário</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Como funciona</th>
              <th className="px-3 py-2">Permissão necessária</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.cenario} className="align-top">
                <td className="px-3 py-3 font-semibold">{r.cenario}</td>
                <td className="px-3 py-3">
                  <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${badge[r.suportado]}`}>
                    {label[r.suportado]}
                  </span>
                </td>
                <td className="px-3 py-3 leading-7 text-muted-foreground">{r.como}</td>
                <td className="px-3 py-3 font-mono text-xs text-muted-foreground">{r.permissao}</td>
              </tr>
            ))}
          </tbody>
        </table>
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
  const [tokenError, setTokenError] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: (tok: string) => saveGithubToken({ data: { token: tok } }),
    onSuccess: (d) => {
      toast.success(`Conectado como @${d.username}`);
      setToken("");
      setTokenError(null);
      qc.invalidateQueries({ queryKey: ["gh-status"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Token inválido"),
  });

  function connect() {
    const t = token.trim();
    if (t.length < 10) {
      setTokenError("Cole um token do GitHub para conectar. O campo está vazio ou curto demais — gere em github.com/settings/tokens (fine-grained recomendado).");
      return;
    }
    setTokenError(null);
    save.mutate(t);
  }

  const disc = useMutation({
    mutationFn: () => disconnectGithub(),
    onSuccess: () => {
      toast.success("Desconectado — credencial apagada do servidor");
      qc.invalidateQueries({ queryKey: ["gh-status"] });
    },
  });

  const s = status.data;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Github className="h-7 w-7" /> GitHub
        </h1>
        <p className="mt-2 text-muted-foreground">
          Publique repositórios direto daqui — com escopo mínimo, token criptografado, diff preview e opção de Pull Request.
        </p>
      </div>

      {policyChanged && (
        <div className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm leading-7">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-warning" />
          <span>
            Nossa política de armazenamento de credenciais foi atualizada. Revise a seção “Como sua credencial é tratada” abaixo e, se preferir, reconecte com um token novo.
          </span>
        </div>
      )}

      <MoreInfo title="Segurança do token e fluxo de publicação">
        <CredentialSpecSheet />
        <SecurityDisclosure />
        <FlowDisclosure />
        <CapabilityMatrix />
      </MoreInfo>


      <div className="rounded-xl border border-border bg-card p-6">
        {s?.connected ? (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-6 w-6 text-success" />
                <div>
                  <p className="font-semibold">Conectado como @{s.username}</p>
                  <p className="text-xs text-muted-foreground">
                    Token •••• {s.last4} · conectado em {new Date(s.connected_at).toLocaleDateString("pt-BR")} · último uso:{" "}
                    {s.last_used_at ? new Date(s.last_used_at).toLocaleString("pt-BR") : "nunca"}
                  </p>
                </div>
              </div>
              <button
                onClick={() => disc.mutate()}
                disabled={disc.isPending}
                className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary"
              >
                Desconectar e apagar token
              </button>
            </div>

            <div className="rounded-lg border border-border bg-secondary/40 p-4">
              <p className="text-sm font-semibold">Permissões concedidas a este token</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(s.scopes ?? []).length === 0 ? (
                  <span className="text-sm text-muted-foreground">
                    Token de granularidade fina (fine-grained) — as permissões são definidas no próprio GitHub.
                  </span>
                ) : (
                  s.scopes.map((sc) => (
                    <span key={sc} className="rounded-md bg-primary/15 px-2 py-1 font-mono text-xs text-primary">
                      {sc}
                    </span>
                  ))
                )}
              </div>
              {(s.extra_scopes?.length ?? 0) > 0 && (
                <p className="mt-3 flex items-start gap-2 text-sm leading-7 text-warning">
                  <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
                  Este token tem permissões além do necessário ({s.extra_scopes.join(", ")}). Recomendamos revogá-lo e gerar outro apenas com `repo`.
                </p>
              )}
              <a href={MANAGE_URL} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1 text-sm text-primary underline underline-offset-2 decoration-primary/60">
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
                  Recomendado:{" "}
                  <a className="text-primary underline underline-offset-2 decoration-primary/60" href={FINE_GRAINED_URL} target="_blank" rel="noreferrer">
                    token fine-grained
                  </a>{" "}
                  com <strong>Contents: Read and write</strong> + <strong>Metadata: Read</strong> (e{" "}
                  <strong>Pull requests: Read and write</strong> se for usar PR), limitado aos repositórios que você escolher.
                  Alternativa:{" "}
                  <a className="text-primary underline underline-offset-2 decoration-primary/60" href={TOKEN_URL} target="_blank" rel="noreferrer">
                    token clássico com o escopo mínimo <code className="font-mono">repo</code>
                  </a>
                  . Em ambos, recomendamos validade de 30 dias. Recusamos tokens sem permissão suficiente e avisamos se houver
                  permissões extras. O token é criptografado com AES-256-GCM no servidor e você pode apagá-lo a qualquer momento.
                </p>
              </div>
            </div>
            <div>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={token}
                  onChange={(e) => {
                    setToken(e.target.value);
                    if (tokenError) setTokenError(null);
                  }}
                  placeholder="ghp_... ou token fine-grained"
                  aria-label="Token de acesso do GitHub"
                  aria-invalid={!!tokenError}
                  aria-describedby="gh-token-hint"
                  autoComplete="off"
                  className="flex-1 rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono"
                />
                <button
                  onClick={connect}
                  disabled={save.isPending}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                >
                  {save.isPending ? "Validando..." : "Conectar com segurança"}
                </button>
              </div>
              <p id="gh-token-hint" role={tokenError ? "alert" : undefined} className={`mt-2 text-xs ${tokenError ? "font-medium text-destructive" : "text-muted-foreground"}`}>
                {tokenError ?? "Cole o token (fine-grained recomendado, ou clássico só com escopo repo). Nada é salvo se a validação no GitHub falhar."}
              </p>
            </div>
          </div>
        )}
      </div>

      {s?.connected && <PublishForm username={s.username ?? ""} />}
    </div>
  );
}

function PublishForm({ username }: { username: string }) {
  const qc = useQueryClient();
  const [targetMode, setTargetMode] = useState<"new_repo" | "existing_repo">("new_repo");
  const [publishMode, setPublishMode] = useState<"push_existing" | "pull_request">("push_existing");

  const [owner, setOwner] = useState(username);
  const [repoName, setRepoName] = useState("");
  const [desc, setDesc] = useState("");
  const [isPrivate, setPrivate] = useState(false);
  const [license, setLicense] = useState<"mit" | "apache-2.0" | "gpl-3.0" | "unlicense" | "none">("mit");
  const [files, setFiles] = useState<{ path: string; content: string }[]>([{ path: "src/main.ts", content: "// hello\n" }]);
  const [commitMsg, setCommitMsg] = useState("feat: primeiro commit via Arsenal Tech");
  const [readmeContent, setReadmeContent] = useState<string | null>(null);
  const [diff, setDiff] = useState<Awaited<ReturnType<typeof previewPublishDiff>> | null>(null);
  const [branch, setBranch] = useState("");

  const repoInfo = useQuery({
    queryKey: ["gh-repo-info", owner, repoName],
    queryFn: () => getRepoInfo({ data: { owner, repo: repoName } }),
    enabled: targetMode === "existing_repo" && !!owner && !!repoName,
    retry: false,
  });

  const branches = useQuery({
    queryKey: ["gh-branches", owner, repoName],
    queryFn: () => listRepoBranches({ data: { owner, repo: repoName } }),
    enabled: targetMode === "existing_repo" && !!repoInfo.data?.exists,
    retry: false,
  });

  useEffect(() => {
    if (branches.data?.default_branch && !branch) setBranch(branches.data.default_branch);
  }, [branches.data, branch]);

  const targetBranch = branch || repoInfo.data?.default_branch || "main";

  const commits = useQuery({
    queryKey: ["gh-commits", owner, repoName, targetBranch],
    queryFn: () => listRepoCommits({ data: { owner, repo: repoName, branch: targetBranch } }),
    enabled: targetMode === "existing_repo" && !!repoInfo.data?.exists && !!targetBranch,
    retry: false,
  });


  const genDocs = useMutation({
    mutationFn: () => generateReadme({ data: { project_name: repoName || "meu-projeto", description: desc, code_samples: files.slice(0, 10) } }),
    onSuccess: (d) => {
      setReadmeContent(d.readme);
      setFiles((prev) => {
        const withoutReadme = prev.filter((f) => f.path !== "README.md" && f.path !== ".gitignore");
        return [
          { path: "README.md", content: d.readme },
          { path: ".gitignore", content: d.gitignore },
          ...withoutReadme,
        ];
      });
      toast.success(`Docs geradas. Licença recomendada: ${d.license_recommendation.license}`);
    },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  const preview = useMutation({
    mutationFn: () =>
      previewPublishDiff({
        data: { owner, repo: repoName, branch: targetBranch, files },
      }),
    onSuccess: (d) => {
      setDiff(d);
      toast.success("Diff calculado — revise as alterações antes de publicar");
    },
    onError: (e) => handleFeatureError(e, "Falha ao calcular diff"),
  });

  const publish = useMutation({
    mutationFn: () =>
      publishToRepo({
        data: {
          mode: targetMode === "new_repo" ? "new_repo" : publishMode,
          owner,
          repo: repoName,
          description: desc,
          private: isPrivate,
          license,
          files,
          commit_message: commitMsg,
          target_branch: targetBranch,
        },
      }),
    onSuccess: (d) => {
      toast.success(d.mode === "pull_request" ? `Pull request aberto em ${d.full_name}` : `Publicado em ${d.full_name}`);
      qc.invalidateQueries({ queryKey: ["gh-commits"] });
      qc.invalidateQueries({ queryKey: ["gh-branches"] });
      setDiff(null);
      window.open(d.url, "_blank");
    },

    onError: (e) => handleFeatureError(e, "Falha ao publicar"),
  });

  function addFile() {
    setFiles((f) => [...f, { path: "", content: "" }]);
  }
  function updateFile(i: number, k: "path" | "content", v: string) {
    setFiles((f) => f.map((x, idx) => (idx === i ? { ...x, [k]: v } : x)));
  }
  function removeFile(i: number) {
    setFiles((f) => f.filter((_, idx) => idx !== i));
  }

  const isExisting = targetMode === "existing_repo";
  const repoExists = repoInfo.data?.exists ?? false;
  const canPreview = isExisting && repoExists && !repoInfo.isLoading && !preview.isPending;
  const hasModifiedFiles = (diff?.will_overwrite ?? 0) > 0;

  return (
    <div className="rounded-xl border border-border bg-card p-6 space-y-6">
      <div>
        <h2 className="font-semibold text-lg">Publicar no GitHub</h2>
        <p className="text-sm text-muted-foreground">Escolha se quer criar um novo repositório ou atualizar um existente.</p>
      </div>

      {/* Target mode selector */}
      <div className="grid gap-3 md:grid-cols-2">
        <button
          type="button"
          onClick={() => {
            setTargetMode("new_repo");
            setDiff(null);
          }}
          className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
            targetMode === "new_repo" ? "border-primary bg-primary/10" : "border-border bg-secondary/40 hover:bg-secondary"
          }`}
        >
          <FilePlus className="h-5 w-5 text-primary" />
          <div>
            <p className="font-semibold">Novo repositório</p>
            <p className="text-xs text-muted-foreground">Cria o repo e envia o primeiro commit.</p>
          </div>
        </button>
        <button
          type="button"
          onClick={() => {
            setTargetMode("existing_repo");
            setDiff(null);
          }}
          className={`flex items-center gap-3 rounded-lg border p-4 text-left transition-colors ${
            targetMode === "existing_repo" ? "border-primary bg-primary/10" : "border-border bg-secondary/40 hover:bg-secondary"
          }`}
        >
          <FileEdit className="h-5 w-5 text-primary" />
          <div>
            <p className="font-semibold">Repositório existente</p>
            <p className="text-xs text-muted-foreground">Com diff preview e opção de Pull Request.</p>
          </div>
        </button>
      </div>

      {/* Repo identification */}
      <div className="grid gap-3 md:grid-cols-2">
        {isExisting && (
          <input
            value={owner}
            onChange={(e) => {
              setOwner(e.target.value);
              setDiff(null);
            }}
            placeholder="owner (ex.: seu-usuario)"
            className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono"
          />
        )}
        <input
          value={repoName}
          onChange={(e) => {
            setRepoName(e.target.value);
            setDiff(null);
          }}
          placeholder={isExisting ? "nome-do-repo" : "nome-do-novo-repo"}
          className="rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono"
        />
      </div>

      {isExisting && repoInfo.isLoading && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Verificando repositório...
        </p>
      )}
      {isExisting && repoInfo.error && (
        <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{repoInfo.error instanceof Error ? repoInfo.error.message : "Erro ao verificar repositório"}</span>
        </div>
      )}
      {isExisting && repoInfo.data && (
        <div
          className={`flex items-start gap-2 rounded-lg border p-3 text-sm ${
            repoInfo.data.exists ? "border-success/30 bg-success/10 text-success" : "border-warning/30 bg-warning/10 text-warning"
          }`}
        >
          {repoInfo.data.exists ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
          <span>
            {repoInfo.data.exists
              ? `Repositório encontrado: ${repoInfo.data.owner}/${repoInfo.data.repo} · branch padrão: ${repoInfo.data.default_branch} · ${repoInfo.data.private ? "privado" : "público"}`
              : `Repositório ${owner}/${repoName} não encontrado. Verifique o nome ou escolha "Novo repositório".`}
          </span>
        </div>
      )}

      {/* Branch alvo + histórico de commits */}
      {isExisting && repoExists && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <GitBranch className="h-4 w-4 text-primary" /> Branch alvo
            </p>
            {branches.isLoading ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando branches...
              </p>
            ) : (
              <>
                <select
                  value={targetBranch}
                  onChange={(e) => {
                    setBranch(e.target.value);
                    setDiff(null);
                  }}
                  className="mt-3 w-full rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono"
                >
                  {(branches.data?.branches ?? [{ name: targetBranch, protected: false }]).map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                      {b.name === branches.data?.default_branch ? " (padrão)" : ""}
                      {b.protected ? " · protegida" : ""}
                    </option>
                  ))}
                </select>
                {branches.data?.branches.find((b) => b.name === targetBranch)?.protected && (
                  <p className="mt-2 flex items-start gap-2 text-xs leading-6 text-warning">
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Branch protegida: o push direto provavelmente será recusado pelo GitHub. Use o modo Pull Request.
                  </p>
                )}
                <p className="mt-2 text-xs leading-6 text-muted-foreground">
                  Publicamos sempre sobre o HEAD atual desta branch — o histórico anterior é preservado.
                </p>
              </>
            )}
          </div>

          <div className="rounded-lg border border-border bg-secondary/40 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <GitCommit className="h-4 w-4 text-primary" /> Histórico recente de <code className="font-mono">{targetBranch}</code>
            </p>
            {commits.isLoading ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" /> Carregando commits...
              </p>
            ) : commits.error ? (
              <p className="mt-3 text-sm text-muted-foreground">Não foi possível ler o histórico desta branch.</p>
            ) : (
              <ul className="mt-3 max-h-48 space-y-2 overflow-auto">
                {(commits.data ?? []).map((c) => (
                  <li key={c.sha} className="flex items-start gap-2 text-xs leading-6">
                    <code className="shrink-0 rounded bg-input px-1.5 py-0.5 font-mono">{c.short_sha}</code>
                    <a href={c.url} target="_blank" rel="noreferrer" className="flex-1 hover:text-primary">
                      <span className="font-medium">{c.message}</span>
                      <span className="block text-muted-foreground">
                        {c.author} · {new Date(c.date).toLocaleString("pt-BR")}
                      </span>
                    </a>
                  </li>
                ))}
                {(commits.data ?? []).length === 0 && (
                  <li className="text-sm text-muted-foreground">Nenhum commit encontrado nesta branch.</li>
                )}
              </ul>
            )}
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              Depois de publicar, o novo commit aparece aqui — é assim que você acompanha a evolução do repositório.
            </p>
          </div>
        </div>
      )}



      {/* New repo options */}
      {!isExisting && (
        <>
          <div className="grid gap-3 md:grid-cols-2">
            <select
              value={license}
              onChange={(e) => setLicense(e.target.value as never)}
              className="rounded-lg border border-border bg-input px-3 py-2 text-sm"
            >
              <option value="mit">MIT (permissiva, mais popular)</option>
              <option value="apache-2.0">Apache-2.0 (permissiva + patentes)</option>
              <option value="gpl-3.0">GPL-3.0 (copyleft)</option>
              <option value="unlicense">Unlicense (domínio público)</option>
              <option value="none">Sem licença</option>
            </select>
            <label className="flex items-center gap-2 text-sm px-1">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} /> Repositório privado
            </label>
          </div>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Descrição curta"
            className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm"
          />
        </>
      )}

      {/* Existing repo publish mode + preview */}
      {isExisting && repoExists && (
        <div className="space-y-4 rounded-lg border border-border bg-secondary/40 p-4">
          <p className="text-sm font-semibold">Como publicar no repositório existente</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setPublishMode("push_existing")}
              className={`rounded-md px-3 py-1.5 text-sm ${
                publishMode === "push_existing"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-input hover:bg-secondary"
              }`}
            >
              Push direto na branch
            </button>
            <button
              type="button"
              onClick={() => setPublishMode("pull_request")}
              className={`rounded-md px-3 py-1.5 text-sm ${
                publishMode === "pull_request"
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-input hover:bg-secondary"
              }`}
            >
              Abrir Pull Request
            </button>
          </div>
          <p className="text-sm leading-7 text-muted-foreground">
            {publishMode === "push_existing" ? (
              <>
                <strong>Push direto:</strong> o commit será aplicado imediatamente na branch <code>{targetBranch}</code>. Use
                apenas se você é o mantenedor e confia no diff.
              </>
            ) : (
              <>
                <strong>Pull Request:</strong> criamos uma branch temporária (ex.: <code>arsenal-tech-update-123</code>) e abrimos um PR para revisão. A
                branch principal só muda quando você fizer merge no GitHub.
              </>
            )}
          </p>

          <button
            type="button"
            onClick={() => preview.mutate()}
            disabled={!canPreview}
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-secondary disabled:opacity-50"
          >
            {preview.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
            Pré-visualizar diff
          </button>

          {diff && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">
                  Diff em <code className="font-mono">{diff.owner}/{diff.repo}</code> · branch{" "}
                  <code className="font-mono">{diff.branch}</code>
                </p>
                <span className="text-xs text-muted-foreground">
                  base: {diff.base_commit.slice(0, 7)} · {diff.changes.length} arquivo(s)
                </span>
              </div>
              <div className="max-h-80 overflow-auto rounded-lg border border-border bg-background">
                <table className="w-full text-sm">
                  <thead className="bg-secondary/60 text-left text-xs uppercase text-muted-foreground">
                    <tr>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Arquivo</th>
                      <th className="px-3 py-2 text-right">Tamanho</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {diff.changes.map((c) => (
                      <tr key={c.path} className={c.status === "added" ? "bg-success/5" : c.status === "modified" ? "bg-warning/5" : "opacity-60"}>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium ${
                              c.status === "added"
                                ? "bg-success/15 text-success"
                                : c.status === "modified"
                                ? "bg-warning/15 text-warning"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {c.status === "added" ? <FilePlus className="h-3 w-3" /> : c.status === "modified" ? <FileEdit className="h-3 w-3" /> : <FileCheck className="h-3 w-3" />}
                            {c.status === "added" ? "novo" : c.status === "modified" ? "substituído" : "inalterado"}
                          </span>
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">{c.path}</td>
                        <td className="px-3 py-2 text-right text-xs text-muted-foreground">{c.size} bytes</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasModifiedFiles && (
                <p className="flex items-start gap-2 text-sm leading-7 text-warning">
                  <AlertTriangle className="mt-1 h-4 w-4 shrink-0" />
                  <span>
                    <strong>Atenção:</strong> {diff.will_overwrite} arquivo(s) existente(s) serão substituídos. O conteúdo antigo será preservado no
                    histórico do Git, mas a versão atual deles será a que você enviou. Para revisar antes, escolha <strong>Abrir Pull Request</strong>.
                  </span>
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Files editor */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium">Arquivos ({files.length})</span>
          <div className="flex gap-2">
            <button
              onClick={() => genDocs.mutate()}
              disabled={genDocs.isPending}
              className="rounded-md border border-border px-3 py-1 text-xs hover:bg-secondary"
            >
              {genDocs.isPending ? "Gerando..." : "🤖 Gerar README + .gitignore + licença"}
            </button>
            <button onClick={addFile} className="rounded-md bg-primary/20 text-primary px-3 py-1 text-xs">
              + arquivo
            </button>
          </div>
        </div>
        <div className="space-y-2 max-h-96 overflow-auto">
          {files.map((f, i) => (
            <div key={i} className="rounded-lg border border-border bg-input">
              <div className="flex items-center gap-2 border-b border-border px-2 py-1">
                <input
                  value={f.path}
                  onChange={(e) => updateFile(i, "path", e.target.value)}
                  placeholder="caminho/do/arquivo.ts"
                  className="flex-1 bg-transparent px-1 py-0.5 text-xs font-mono outline-none"
                />
                <button onClick={() => removeFile(i)} className="text-xs text-destructive">
                  ×
                </button>
              </div>
              <textarea
                value={f.content}
                onChange={(e) => updateFile(i, "content", e.target.value)}
                rows={3}
                className="w-full bg-transparent p-2 text-xs font-mono outline-none"
              />
            </div>
          ))}
        </div>
      </div>

      <input
        value={commitMsg}
        onChange={(e) => setCommitMsg(e.target.value)}
        className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm font-mono"
      />

      <button
        onClick={() => publish.mutate()}
        disabled={!repoName || publish.isPending || (isExisting && !repoExists)}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {publish.isPending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Publicando...
          </>
        ) : (
          <>
            <ArrowRight className="h-4 w-4" />
            {targetMode === "new_repo"
              ? "Criar repositório e enviar"
              : publishMode === "pull_request"
              ? "Abrir Pull Request"
              : "Publicar na branch"}
          </>
        )}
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
