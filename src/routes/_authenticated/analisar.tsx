import { MoreInfo } from "@/components/MoreInfo";
import { createFileRoute, Link } from "@tanstack/react-router";
import CodePrivacyPanel from "@/components/CodePrivacyPanel";
import ProjectMap from "@/components/ProjectMap";
import { buildProjectGraph, graphDigest, type Depth, type Exclusion } from "@/lib/project-graph";
import { useMemo, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import JSZip from "jszip";
import ReactMarkdown from "react-markdown";
import { Upload, FileCode2, ShieldAlert, Bug, Sparkles, BookOpen, Loader2, PackageCheck, Terminal, Code2, CheckCircle2, Info, ScanLine, AlertTriangle, GitCompare, FolderTree, Download, Github, Pencil } from "lucide-react";
import { analyzeCode, type AnalysisResult } from "@/lib/ai.functions";
import CodeBlock, { markdownCodeComponents } from "@/components/CodeBlock";
import CodeWorkspace, { type WorkspaceFile } from "@/components/CodeWorkspace";
import { useSubscription, isQuotaError } from "@/hooks/use-subscription";
import { proseCompact } from "@/lib/prose";
import { buildAnalysisPdf, downloadBlob } from "@/lib/analysis-report-pdf";
import { categoryLabel, normalizeCategory } from "@/lib/dictionary-categories";
import { GraduationCap as GraduationCapIcon } from "lucide-react";

export const Route = createFileRoute("/_authenticated/analisar")({
  component: Analisar,
  head: () => ({
    meta: [
      { title: "Analisar código · Arsenal Tech" },
      { name: "description", content: "Cole snippet ou envie .zip. Suporta TypeScript, Python, Go, Java, React, Next.js, Vue, monorepos e mais. IA detecta stack e entrega Raio-X profissional." },
    ],
  }),
});

const CODE_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|py|rb|php|go|rs|java|kt|swift|c|cc|cpp|h|hpp|cs|sql|sh|bash|html|css|scss|json|yaml|yml|toml|md|vue|svelte|astro)$/i;

function Analisar() {
  const [mode, setMode] = useState<"paste" | "zip">("paste");
  const [code, setCode] = useState("");
  const [filename, setFilename] = useState("");
  const [files, setFiles] = useState<WorkspaceFile[]>([]);
  const [exclusions, setExclusions] = useState<Exclusion[]>([]);
  const [depth, setDepth] = useState<Depth>("profunda");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [quotaMsg, setQuotaMsg] = useState<string | null>(null);
  const { planDef } = useSubscription();

  const graph = useMemo(
    () => (files.length ? buildProjectGraph(files, exclusions, depth) : null),
    [files, exclusions, depth],
  );

  const analyze = useMutation({
    mutationFn: (payload: { code: string; filename?: string; projectContext?: string; depth?: Depth }) =>
      analyzeCode({ data: payload }),
    onSuccess: (r) => { setResult(r); toast.success(`Análise concluída · ${r.detected_language}`); },
    onError: (e) => {
      if (isQuotaError(e)) setQuotaMsg((e as Error).message);
      else toast.error(e instanceof Error ? e.message : "Falha");
    },
  });

  async function onZip(file: File) {
    try {
      if (file.size > planDef.upload.maxMb * 1024 * 1024) {
        setQuotaMsg(
          `Arquivos de até ${planDef.upload.maxMb} MB por envio nesta implantação. Compacte só o código-fonte (sem node_modules/build) ou envie em partes menores.`,
        );
        return;
      }
      toast.loading("Lendo arquivo...", { id: "zip" });
      const zip = await JSZip.loadAsync(file);
      const parts: string[] = [];
      const loaded: WorkspaceFile[] = [];
      const skipped: Exclusion[] = [];
      let count = 0;
      const promises: Promise<void>[] = [];
      zip.forEach((rawPath, entry) => {
        if (entry.dir) return;
        // Zips do Windows podem usar "\" como separador: normaliza pra "/" em tudo.
        const path = rawPath.replaceAll("\\", "/").replace(/^\.\//, "");
        if (path.includes("node_modules")) { skipped.push({ path, reason: "dependência instalada (node_modules)" }); return; }
        if (path.includes(".git/")) { skipped.push({ path, reason: "metadados do Git" }); return; }
        if (path.includes("/dist/") || path.includes("/build/")) { skipped.push({ path, reason: "artefato de build gerado" }); return; }
        if (path.split("/").pop()?.startsWith(".env")) { skipped.push({ path, reason: "arquivo de segredos (.env) — nunca é lido" }); return; }
        if (!CODE_EXT.test(path)) { skipped.push({ path, reason: "extensão não textual/binária" }); return; }
        if (depth === "superficial" && /(^|\/)(tests?|__tests__|spec|e2e|stories)\//i.test(path)) {
          skipped.push({ path, reason: "teste/desenvolvimento (excluído na análise superficial)" });
          return;
        }
        if (count++ >= planDef.upload.maxFiles) { skipped.push({ path, reason: `limite de ${planDef.upload.maxFiles} arquivos por envio` }); return; }
        promises.push(entry.async("string").then((c) => {
          loaded.push({ path, content: c });
          parts.push(`\n\n===== ${path} =====\n${c.slice(0, 4000)}`);
        }));
      });
      await Promise.all(promises);
      toast.dismiss("zip");
      if (!parts.length) { toast.error("Nenhum arquivo de código encontrado no .zip"); return; }
      loaded.sort((a, b) => a.path.localeCompare(b.path));
      setFiles(loaded);
      setExclusions(skipped);
      setCode(parts.join(""));
      setFilename(file.name);
      toast.success(`${parts.length} arquivos carregados · ${skipped.length} excluídos`);
    } catch (e) {
      toast.dismiss("zip");
      toast.error(e instanceof Error ? e.message : "Erro ao ler zip");
    }
  }

  return (
    <div className="space-y-6">

      <div className="space-y-4">
        <div>
          <h1 className="text-3xl font-bold">Analisar código</h1>
          <p className="mt-2 text-muted-foreground">Cole um trecho ou envie um .zip.</p>
        </div>

        <MoreInfo title="Stacks, limites, metodologia e privacidade">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <Code2 className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">Stacks suportadas</h3>
            </div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2"><span className="text-primary">•</span><span><strong>Linguagens:</strong> TypeScript, JavaScript, Python, Ruby, PHP, Go, Rust, Java, Kotlin, Swift, C/C++, C#, SQL, Shell e mais.</span></li>
              <li className="flex items-start gap-2"><span className="text-primary">•</span><span><strong>Frameworks:</strong> React, Next.js, Vue, Svelte, Astro, Angular, Node, Express, FastAPI, Django, Rails, Laravel, Spring Boot.</span></li>
              <li className="flex items-start gap-2"><span className="text-primary">•</span><span><strong>Front + estilo:</strong> Tailwind CSS, shadcn/ui, Material UI, Styled Components, Sass.</span></li>
              <li className="flex items-start gap-2"><span className="text-primary">•</span><span><strong>Banco / backend:</strong> PostgreSQL, Supabase, Prisma, MongoDB, Firebase, Redis, GraphQL, REST.</span></li>
            </ul>
            <Link to="/compatibilidade" className="mt-3 inline-block text-sm text-primary underline underline-offset-2 decoration-primary/60">
              Ver matriz completa (versões, gerenciadores e monorepos) →
            </Link>
          </div>


          <div className="rounded-xl border border-border bg-card p-5">
            <div className="flex items-center gap-2 mb-3">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              <h3 className="font-semibold">O que a análise entrega</h3>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Linguagem detectada</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Framework e estilo</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Problemas de segurança</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Bugs e gargalos</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Pré-requisitos para rodar</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Refactor sugerido</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Raio-X linha a linha</li>
              <li className="flex items-center gap-2"><span className="text-primary">✓</span> Conceitos salvos no dicionário</li>
            </ul>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-start gap-3">
            <Info className="h-4 w-4 text-primary mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-medium text-foreground">Limites e estrutura de projeto</p>
              <p className="mt-1">
                Nesta implantação pessoal (sem login nem cobrança): até <strong>{planDef.upload.maxMb} MB</strong> por .zip,
                <strong> {planDef.upload.maxFiles} arquivos</strong> lidos por análise e snippets de até <strong>{planDef.maxSnippetChars.toLocaleString("pt-BR")} caracteres</strong>.{" "}
                <Link to="/planos" className="text-primary underline">Ver catálogo de planos e limites</Link>.
                A IA ignora automaticamente <code className="text-xs bg-secondary px-1 rounded">node_modules</code>,
                <code className="text-xs bg-secondary px-1 rounded">.git</code>,
                <code className="text-xs bg-secondary px-1 rounded">dist</code>,
                <code className="text-xs bg-secondary px-1 rounded">build</code> e arquivos binários.
                Monorepos e subpastas são aceitos: a IA lê cada arquivo com o caminho completo relativo ao .zip.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 text-sm text-muted-foreground">
          <strong className="text-foreground">Matriz de compatibilidade por stack.</strong> Versões aceitas,
          frameworks reconhecidos, gerenciadores de pacote e o que entra (ou não) em monorepos estão na página{" "}
          <Link to="/compatibilidade" className="text-primary underline">
            Compatibilidade
          </Link>
          .
        </div>


        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <ScanLine className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Escopo e metodologia da análise</h3>
            <AlertTriangle className="h-4 w-4 text-muted-foreground ml-auto" />
          </div>
          <div className="grid gap-4 md:grid-cols-2 text-sm text-muted-foreground">
            <div className="space-y-3">
              <p>
                <strong className="text-foreground">Classificação:</strong> SAST assistido por IA. Verificações
                determinísticas (regex e AST leve) rodam antes da IA e o modelo de linguagem interpreta o contexto. Não é
                DAST, não é pentest e não substitui Semgrep, CodeQL, SonarQube ou Snyk.
              </p>
              <p>
                <strong className="text-foreground">Referências:</strong> os critérios são mapeados para{" "}
                <strong className="text-foreground">CWE (MITRE)</strong> e{" "}
                <strong className="text-foreground">OWASP Top 10 2021 / ASVS 4.0</strong> — por exemplo CWE-798
                (credenciais fixas), CWE-89 (SQL injection), CWE-942 (CORS permissivo) e A01 (Broken Access Control).
              </p>
              <p>
                <strong className="text-foreground">O que é coberto:</strong> 7 categorias — segredos expostos, CORS e
                endpoints, injeção (SQL/comando/XSS), autenticação e autorização, validação de entrada, vazamento de
                informação e bugs/loops/imports mortos.
              </p>
            </div>
            <div className="space-y-3">
              <p>
                <strong className="text-foreground">Confiança e falsos positivos:</strong> cada categoria declara seu
                nível de confiança (alta/média/baixa) e o risco típico de falso positivo. Não publicamos taxa de acurácia
                porque não medimos em benchmark auditado — preferimos declarar a limitação a exibir número não
                verificável.
              </p>
              <p>
                <strong className="text-foreground">Limitação importante:</strong> este Raio-X é educativo e auxiliar.
                Não executamos o código, não consultamos bases de CVE e não emitimos laudo de conformidade (LGPD, PCI,
                SOC 2, ISO).
              </p>

            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
            <span>Quer conferir os critérios item a item, o modelo usado e casos auditáveis em Node, Python, React e PHP?</span>
            <Link to="/metodologia" className="font-medium text-primary underline">
              Ver metodologia completa
            </Link>
            <span>·</span>
            <Link to="/exemplo-projeto" className="font-medium text-primary underline">
              Ver exemplo de projeto completo analisado
            </Link>
            <span>·</span>
            <Link to="/exemplos-por-stack" className="font-medium text-primary underline">
              Ver casos reproduzíveis por stack (backend, auth, banco, testes, CI/CD)
            </Link>


          </div>
        </div>


        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 mb-4">
            <GitCompare className="h-4 w-4 text-primary" />
            <h3 className="font-semibold">Fluxo de evolução do código</h3>
            <span className="ml-auto text-xs text-muted-foreground">upload → editar → exportar</span>
          </div>
          <ol className="grid gap-3 md:grid-cols-2 text-sm text-muted-foreground">
            <li className="flex items-start gap-2"><Upload className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">1. Upload:</strong> cole um snippet ou envie o .zip do projeto. Nada é executado — apenas lido.</span></li>
            <li className="flex items-start gap-2"><FolderTree className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">2. Árvore de arquivos:</strong> após o Raio-X, o workspace lista cada arquivo do .zip para você inspecionar individualmente.</span></li>
            <li className="flex items-start gap-2"><GitCompare className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">3. Diff:</strong> cada refatoração mostra “Atual” x “Otimizado” lado a lado antes de qualquer mudança.</span></li>
            <li className="flex items-start gap-2"><Pencil className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">4. Edição:</strong> o editor (Monaco, mesmo motor do VS Code) permite ajustar o código direto no navegador.</span></li>
            <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">5. Aplicação seletiva:</strong> aplique correção por correção, com botão de desfazer para cada uma.</span></li>
            <li className="flex items-start gap-2"><Download className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">6. Download:</strong> exporte o arquivo aberto ou o projeto inteiro como .zip corrigido.</span></li>
            <li className="flex items-start gap-2 md:col-span-2"><Github className="h-4 w-4 text-primary mt-0.5 shrink-0" /><span><strong className="text-foreground">7. Sincronização:</strong> publique em um repositório novo ou existente pela tela <Link to="/github" className="text-primary underline">GitHub</Link>, com preview de diff, push direto ou Pull Request para revisão.</span></li>
          </ol>
          <p className="mt-4 text-xs text-muted-foreground">
            Importante: as edições ficam apenas nesta sessão do navegador. Seu computador e seus repositórios só mudam quando você baixa o .zip ou confirma a publicação no GitHub.
          </p>
        </div>




        <CodePrivacyPanel />
        </MoreInfo>

      </div>

      <div className="flex gap-2">
        <button onClick={() => setMode("paste")} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "paste" ? "bg-primary text-primary-foreground" : "border border-border"}`}>Colar código</button>
        <button onClick={() => setMode("zip")} className={`rounded-lg px-4 py-2 text-sm font-medium ${mode === "zip" ? "bg-primary text-primary-foreground" : "border border-border"}`}>Upload de pasta (.zip)</button>
      </div>

      {mode === "paste" ? (
        <div className="space-y-3">
          <input value={filename} onChange={(e) => setFilename(e.target.value)} placeholder="nome do arquivo (opcional)" aria-label="Nome do arquivo (opcional)" className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm" />
          <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={14} placeholder="Cole aqui o código gerado pelo Lovable, v0, Bolt, ou qualquer outro..." aria-label="Código para analisar" className="w-full rounded-lg border border-border bg-input px-4 py-3 font-mono text-xs" />
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-card p-10 text-center hover:border-primary/50">
          <Upload className="h-8 w-8 text-primary" />
          <span className="font-medium">Clique para enviar um .zip</span>
          <span className="text-xs text-muted-foreground">{`Monorepos e subpastas são aceitos. A IA lê até ${planDef.upload.maxFiles} arquivos (limite de ${planDef.upload.maxMb} MB por envio) e ignora node_modules, .git, dist e build.`}</span>
          <input type="file" accept=".zip" className="hidden" onChange={(e) => e.target.files?.[0] && onZip(e.target.files[0])} />
          {filename && <span className="text-xs text-primary mt-2 font-mono">{filename} carregado ({(code.length / 1024).toFixed(1)} KB)</span>}
        </label>
      )}

      <p className="rounded-lg border border-border bg-secondary/30 px-4 py-3 text-xs text-muted-foreground">
        <strong className="text-foreground">Ao enviar:</strong> o código bruto não é gravado em banco nem usado para
        treinar modelos; arquivos <span className="font-mono">.env</span> e segredos são descartados na extração; o
        processamento passa apenas por Lovable e Google (Gemini). Só o resultado pode ficar registrado no servidor
        para gerar verbetes e questões públicos — sem o código bruto.{" "}
        <Link to="/privacidade-do-codigo" className="font-medium text-primary underline">
          Ver política de uploads
        </Link>
        .
      </p>


      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <ScanLine className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold">Profundidade da análise</span>
          <div className="flex gap-2">
            {(["superficial", "profunda"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDepth(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${depth === d ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}
              >
                {d === "superficial" ? "Superficial" : "Profunda"}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {depth === "superficial"
            ? "Superficial: só arquivos e dependências principais. Pastas de teste/stories e devDependencies ficam fora do mapa."
            : "Profunda: inclui arquivos secundários, testes, devDependencies/peerDependencies e a cadeia de imports transitiva entre os arquivos enviados."}{" "}
          Reenvie o .zip depois de trocar a profundidade para aplicar as novas exclusões.
        </p>
      </div>

      {graph && <ProjectMap graph={graph} />}

      <button
        onClick={() =>
          analyze.mutate({
            code,
            filename: filename || undefined,
            depth,
            projectContext: graph ? graphDigest(graph) : undefined,
          })
        }
        disabled={!code || analyze.isPending}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
      >
        {analyze.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Analisando...</> : <><Sparkles className="h-4 w-4" /> Fazer Raio-X</>}
      </button>


      {result && (
        <div id="resultado-workspace" className="scroll-mt-24">
          <CodeWorkspace
            initialFiles={files.length ? files : [{ path: filename.replaceAll("\\", "/") || "snippet.txt", content: code }]}
            suggestions={result.refactor_suggestions}
          />
        </div>
      )}

      {result && <ResultView r={result} filename={filename} code={code} />}
    </div>
  );
}

function Section({ icon: Icon, title, count, id, children }: { icon: React.ComponentType<{ className?: string }>; title: string; count?: number; id?: string; children: React.ReactNode }) {
  return (
    <div id={id} className="scroll-mt-24 rounded-xl border border-border bg-card p-5">
      <div className="flex items-center gap-2 mb-3">
        <Icon className="h-4 w-4 text-primary" />
        <h3 className="font-semibold">{title}</h3>
        {typeof count === "number" && <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs font-mono">{count}</span>}
      </div>
      {children}
    </div>
  );
}

function sevColor(s: string) {
  return s === "alta" ? "text-destructive border-destructive/30 bg-destructive/10" : s === "media" ? "text-warning border-warning/30 bg-warning/10" : "text-muted-foreground border-border";
}

function ResultView({ r, filename, code }: { r: AnalysisResult; filename: string; code: string }) {
  const [pdfBusy, setPdfBusy] = useState(false);
  const toc: Array<{ id: string; label: string }> = [
    { id: "resultado-workspace", label: "Workspace" },
    ...(r.purpose ? [{ id: "raio-x-o-que-faz", label: "O que faz" }] : []),
    ...(r.operational_impact || r.visual_impact ? [{ id: "raio-x-impactos", label: "Impactos" }] : []),
    ...(r.knowledge_required?.length ? [{ id: "raio-x-estudar", label: "O que estudar" }] : []),
    ...(r.line_by_line?.length ? [{ id: "raio-x-linha-a-linha", label: "Linha a linha" }] : []),
    ...(r.prerequisites?.length ? [{ id: "raio-x-pre-requisitos", label: "Pré-requisitos" }] : []),
    { id: "raio-x-seguranca", label: "Segurança" },
    { id: "raio-x-bugs", label: "Bugs" },
    { id: "raio-x-linhas", label: "Raio-X por linha" },
    { id: "raio-x-refactor", label: "Refactor" },
  ];
  return (
    <div className="space-y-4">
      <nav
        aria-label="Seções do resultado"
        className="sticky top-2 z-20 flex flex-wrap gap-1.5 rounded-xl border border-border bg-background/90 p-2 backdrop-blur"
      >
        {toc.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            className="rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
          >
            {t.label}
          </a>
        ))}
      </nav>
      <div className="rounded-xl surface-glow border border-border p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="rounded-full bg-primary/15 text-primary px-3 py-1 text-xs font-mono">{r.detected_language}</span>
          {r.ecosystem.framework && <span className="rounded-full border border-border px-3 py-1 text-xs">Framework: {r.ecosystem.framework}</span>}
          {r.ecosystem.styling && <span className="rounded-full border border-border px-3 py-1 text-xs">Estilo: {r.ecosystem.styling}</span>}
          {r.ecosystem.database && <span className="rounded-full border border-border px-3 py-1 text-xs">DB: {r.ecosystem.database}</span>}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{r.summary}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={async () => {
              setPdfBusy(true);
              try {
                const blob = await buildAnalysisPdf(r, filename, code);
                downloadBlob(blob, `relatorio-${(filename || "snippet").replaceAll("\\", "/").split("/").pop()}.pdf`);
              } catch (e) {
                toast.error("Não foi possível gerar o PDF");
                console.error(e);
              } finally {
                setPdfBusy(false);
              }
            }}
            disabled={pdfBusy}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {pdfBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Baixar relatório completo (PDF)
          </button>
          {r.question_set_slug && (
            <Link to="/questoes" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary">
              <BookOpen className="h-4 w-4" /> Questões criadas na biblioteca
            </Link>
          )}
          {(r.knowledge_required?.length ?? 0) > 0 && (
            <Link to="/dicionario" className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary">
              <BookOpen className="h-4 w-4" /> {r.knowledge_required!.length} temas enviados ao dicionário
            </Link>
          )}
        </div>
      </div>

      {r.purpose && (
        <Section icon={Info} title="O que este código faz" id="raio-x-o-que-faz">
          <div className={proseCompact}><ReactMarkdown components={markdownCodeComponents as never}>{r.purpose}</ReactMarkdown></div>
          {r.technologies?.length ? (
            <ul className="mt-3 space-y-1 text-sm">
              {r.technologies.map((t, i) => <li key={i}><strong>{t.name}</strong> — <span className="text-muted-foreground">{t.role}</span></li>)}
            </ul>
          ) : null}
        </Section>
      )}

      {(r.operational_impact || r.visual_impact) && (
        <Section icon={ScanLine} title="O que ele causa no sistema" id="raio-x-impactos">
          <div className="grid gap-3 md:grid-cols-2 text-sm">
            <div className="rounded-lg border border-border bg-input/30 p-3"><strong className="block mb-1">Operacionalmente</strong><span className="text-muted-foreground">{r.operational_impact}</span></div>
            <div className="rounded-lg border border-border bg-input/30 p-3"><strong className="block mb-1">Visualmente</strong><span className="text-muted-foreground">{r.visual_impact}</span></div>
          </div>
        </Section>
      )}

      {r.knowledge_required?.length ? (
        <Section icon={GraduationCapIcon} title="O que estudar para escrever algo assim" count={r.knowledge_required.length} id="raio-x-estudar">
          <ul className="grid gap-2 md:grid-cols-2">
            {r.knowledge_required.map((k, i) => (
              <li key={i} className="rounded-lg border border-border bg-input/30 p-3">
                <span className="text-[11px] font-mono text-primary">{categoryLabel(normalizeCategory(k.category))}</span>
                <strong className="block text-sm">{k.title}</strong>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {r.line_by_line?.length ? (
        <Section icon={Code2} title="Linha por linha" count={r.line_by_line.length} id="raio-x-linha-a-linha">
          <ul className="max-h-[480px] space-y-2 overflow-auto">
            {r.line_by_line.map((l, i) => (
              <li key={i} className="rounded-lg border border-border bg-input/30 p-3 text-sm">
                <div className="flex gap-2"><span className="font-mono text-xs text-primary">L{l.line}</span><code className="font-mono text-xs break-all">{l.code}</code></div>
                <p className="mt-1">{l.explanation}</p>
                <p className="mt-1 text-xs text-muted-foreground"><strong>Implica:</strong> {l.implication}</p>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {r.prerequisites?.length > 0 && (
        <Section icon={PackageCheck} title="Pré-requisitos para rodar" count={r.prerequisites.length} id="raio-x-pre-requisitos">
          <ul className="space-y-4">
            {r.prerequisites.map((p, i) => (
              <li key={i} className="rounded-lg border border-border bg-input/30 p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Terminal className="h-4 w-4 text-primary" />
                  <strong className="text-sm">{p.title}</strong>
                </div>
                <p className="text-xs text-muted-foreground mb-2">{p.why}</p>
                {p.check_command && (
                  <div className="mb-2">
                    <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Verificar instalação</p>
                    <CodeBlock code={p.check_command} language="bash" filename="terminal" showLineNumbers={false} />
                  </div>
                )}
                {p.steps?.length > 0 && (
                  <div>
                    <p className="text-[10px] font-mono uppercase text-muted-foreground mb-1">Passo a passo</p>
                    <ol className="space-y-2 text-sm list-decimal pl-5">
                      {p.steps.map((s, j) => (
                        <li key={j}>
                          {s.step}
                          {s.command && <CodeBlock code={s.command} language="bash" filename="terminal" showLineNumbers={false} />}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Section icon={ShieldAlert} title="Segurança" count={r.security_issues.length} id="raio-x-seguranca">
          <ul className="space-y-2 text-sm">
            {r.security_issues.length ? r.security_issues.map((s, i) => (
              <li key={i} className={`rounded-md border px-3 py-2 ${sevColor(s.severity)}`}>
                <div className="flex items-center gap-2"><span className="text-[10px] uppercase font-mono">{s.severity}</span><strong>{s.title}</strong>{s.line && <span className="text-xs opacity-60">L{s.line}</span>}</div>
                <p className="mt-1 opacity-90">{s.description}</p>
              </li>
            )) : <li className="text-sm text-muted-foreground">Nenhum problema encontrado.</li>}
          </ul>
        </Section>

        <Section icon={Bug} title="Bugs / gargalos" count={r.bugs.length} id="raio-x-bugs">
          <ul className="space-y-2 text-sm">
            {r.bugs.length ? r.bugs.map((b, i) => (
              <li key={i} className={`rounded-md border px-3 py-2 ${sevColor(b.severity)}`}>
                <div className="flex items-center gap-2"><span className="text-[10px] uppercase font-mono">{b.severity}</span><strong>{b.title}</strong>{b.line && <span className="text-xs opacity-60">L{b.line}</span>}</div>
                <p className="mt-1 opacity-90">{b.description}</p>
              </li>
            )) : <li className="text-sm text-muted-foreground">Nada suspeito.</li>}
          </ul>
        </Section>
      </div>

      <Section icon={FileCode2} title="Raio-X (linha por linha)" count={r.raio_x.length} id="raio-x-linhas">
        <ul className="space-y-4 text-sm">
          {r.raio_x.map((x, i) => (
            <li key={i}>
              {x.line && <span className="mb-1 inline-block font-mono text-xs text-muted-foreground">Linha {x.line}</span>}
              <CodeBlock code={x.snippet} language={r.detected_language.toLowerCase()} showLineNumbers={false} />
              <p className="mt-1 text-muted-foreground">{x.explanation}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section icon={Sparkles} title="Refactor sugerido" count={r.refactor_suggestions.length} id="raio-x-refactor">
        <div className="space-y-6">
          {r.refactor_suggestions.map((s, i) => (
            <div key={i}>
              <h4 className="font-medium text-sm mb-2">{s.title}</h4>
              <div className="grid gap-3 md:grid-cols-2">
                <div>
                  <p className="text-destructive text-[10px] font-mono uppercase mb-1">Atual</p>
                  <CodeBlock code={s.original} language={r.detected_language.toLowerCase()} showLineNumbers={false} />
                </div>
                <div>
                  <p className="text-success text-[10px] font-mono uppercase mb-1">Otimizado</p>
                  <CodeBlock code={s.improved} language={r.detected_language.toLowerCase()} showLineNumbers={false} />
                </div>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">{s.explanation}</p>
            </div>
          ))}
        </div>
      </Section>

      {(r.errors_found.length > 0 || r.new_concepts.length > 0) && (
        <Section icon={BookOpen} title="Salvos no dicionário global" count={r.errors_found.length + r.new_concepts.length}>
          <div className="flex flex-wrap gap-2">
            {r.errors_found.map((e) => (
              <Link key={e.slug} to="/dicionario/$slug" params={{ slug: e.slug }} className="rounded-full border border-destructive/40 bg-destructive/10 text-destructive px-3 py-1 text-xs hover:opacity-80">🐛 {e.title}</Link>
            ))}
            {r.new_concepts.map((c) => (
              <Link key={c.slug} to="/dicionario/$slug" params={{ slug: c.slug }} className="rounded-full border border-primary/40 bg-primary/10 text-primary px-3 py-1 text-xs hover:opacity-80">💡 {c.title}</Link>
            ))}
          </div>
        </Section>
      )}

      <details className="rounded-xl border border-border bg-card p-5">
        <summary className="cursor-pointer font-semibold">Ver como Markdown completo</summary>
        <div className={`${proseCompact} mt-4`}>
          <ReactMarkdown components={markdownCodeComponents as never}>{`## Resumo\n${r.summary}`}</ReactMarkdown>
        </div>
      </details>
    </div>
  );
}
