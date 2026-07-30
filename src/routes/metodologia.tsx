import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  Ban,
  BookMarked,
  Cpu,
  FileSearch,
  Gauge,
  Languages,
  ScanSearch,
  ShieldCheck,
  Target,
} from "lucide-react";
import CodeBlock from "@/components/CodeBlock";
import { PublicHeader } from "@/components/PublicHeader";
import {
  AI_MODEL,
  AUDIT_CASES,
  CONFIDENCE_SCALE,
  DETECTION_LABEL,
  FALSE_POSITIVE_POLICY,
  LANGUAGE_COVERAGE,
  OUT_OF_SCOPE,
  SECURITY_CATEGORIES,
  SEVERITY_RULES,
  STANDARDS_STATEMENT,
} from "@/lib/security-methodology";


export const Route = createFileRoute("/metodologia")({
  ssr: false,
  component: Metodologia,
  head: () => ({
    meta: [
      { title: "Metodologia da análise de segurança · Arsenal Tech" },
      {
        name: "description",
        content:
          "Escopo técnico verificável do Raio-X: categorias analisadas, critérios de detecção, modelo de IA usado, limitações declaradas, tratamento de falsos positivos e exemplos auditáveis em Node, Python, React e PHP.",
      },
      { property: "og:title", content: "Metodologia da análise de segurança · Arsenal Tech" },
      {
        property: "og:description",
        content:
          "Categorias verificadas, critérios de detecção, limites de escopo e casos auditáveis em quatro stacks diferentes.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const SEV_STYLE: Record<string, string> = {
  alta: "bg-destructive/15 text-destructive border-destructive/40",
  media: "bg-warning/15 text-warning border-warning/40",
  baixa: "bg-primary/10 text-primary border-primary/30",
};

const FP_STYLE: Record<string, string> = {
  baixo: "text-primary",
  medio: "text-warning",
  alto: "text-destructive",
};

const CONF_STYLE: Record<string, string> = {
  alta: "text-primary",
  media: "text-warning",
  baixa: "text-destructive",
};


function Metodologia() {
  const [caseId, setCaseId] = useState(AUDIT_CASES[0].id);
  const audit = AUDIT_CASES.find((c) => c.id === caseId) ?? AUDIT_CASES[0];

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl space-y-14 px-6 py-12">
        <section>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Documento técnico aberto
          </span>
          <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Metodologia da análise de segurança</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            Esta página existe para que você possa <strong className="text-foreground">conferir</strong> o que a análise faz
            antes de confiar nela. Abaixo estão o modelo usado, cada categoria verificada com seus critérios, o que está
            explicitamente fora do escopo, como tratamos falsos positivos e casos auditáveis em quatro stacks.
          </p>
        </section>

        {/* Modelo e pipeline */}
        <section>
          <div className="flex items-center gap-2">
            <Cpu className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Como a análise roda</h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {[
              { label: "Provedor", value: AI_MODEL.provider },
              { label: "Modelo", value: AI_MODEL.model },
              { label: "Temperatura", value: String(AI_MODEL.temperature) },
              { label: "Formato de saída", value: AI_MODEL.output },
              { label: "Limite de contexto", value: AI_MODEL.contextLimit },
              { label: "Execução do código", value: "Nenhuma — apenas leitura estática do texto enviado" },
            ].map((m) => (
              <div key={m.label} className="rounded-xl border border-border bg-card p-4">
                <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{m.label}</div>
                <div className="mt-1 text-sm font-semibold break-words">{m.value}</div>
              </div>
            ))}
          </div>
          <ol className="mt-6 grid gap-3 text-sm text-muted-foreground md:grid-cols-4">
            <li className="rounded-lg border border-border bg-card/60 p-4">
              <strong className="text-foreground">1. Ingestão</strong>
              <p className="mt-1">Snippet ou .zip lido no navegador; pastas de build e arquivos .env são descartados antes do envio.</p>
            </li>
            <li className="rounded-lg border border-border bg-card/60 p-4">
              <strong className="text-foreground">2. Heurísticas</strong>
              <p className="mt-1">Padrões determinísticos (formatos de chave, concatenação em SQL, CORS aberto) guiam o que o modelo deve procurar.</p>
            </li>
            <li className="rounded-lg border border-border bg-card/60 p-4">
              <strong className="text-foreground">3. Modelo de linguagem</strong>
              <p className="mt-1">Interpreta o contexto e devolve JSON com severidade, título, descrição e linha de cada achado.</p>
            </li>
            <li className="rounded-lg border border-border bg-card/60 p-4">
              <strong className="text-foreground">4. Revisão humana</strong>
              <p className="mt-1">Você decide: nenhuma correção é aplicada sem clique explícito no workspace.</p>
            </li>
          </ol>
        </section>

        {/* Classificação e padrões */}
        <section>
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Classificação, padrões e referências</h2>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Antes de qualquer resultado: o que este produto é, em que padrões os critérios se apoiam e o que
            deliberadamente não afirmamos.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {STANDARDS_STATEMENT.map((s) => (
              <div key={s.title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Cobertura por linguagem */}
        <section>
          <div className="flex items-center gap-2">
            <Languages className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Linguagens cobertas e profundidade</h2>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            A camada determinística tem profundidade diferente por linguagem. O modelo de linguagem lê qualquer texto,
            mas só as verificações abaixo são reprodutíveis sem IA.
          </p>
          <div className="mt-6 overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-secondary/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Linguagem / ecossistema</th>
                  <th className="px-4 py-3 font-medium">Análise determinística</th>
                  <th className="px-4 py-3 font-medium">Categorias aplicáveis</th>
                  <th className="px-4 py-3 font-medium">Profundidade</th>
                </tr>
              </thead>
              <tbody>
                {LANGUAGE_COVERAGE.map((l) => (
                  <tr key={l.language} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{l.language}</td>
                    <td className="px-4 py-3 text-muted-foreground">{l.parsing}</td>
                    <td className="px-4 py-3 text-muted-foreground">{l.categories}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md border border-border bg-secondary px-2 py-0.5 text-xs">{l.depth}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Categorias */}
        <section>
          <div className="flex items-center gap-2">
            <ScanSearch className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Categorias verificadas e seus critérios</h2>
          </div>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Cada categoria declara o que é procurado, quais verificações são determinísticas (rodam sem IA), as
            referências CWE/OWASP que embasam o critério, o nível de confiança, o risco de falso positivo e o que não é
            coberto.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {SECURITY_CATEGORIES.map((c) => (
              <article key={c.id} className="rounded-xl border border-border bg-card p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{c.title}</h3>
                  <span className="rounded-full border border-border px-2 py-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                    {DETECTION_LABEL[c.kind]}
                  </span>
                </div>
                <div className="mt-2 flex flex-wrap gap-3 font-mono text-[11px]">
                  <span className={CONF_STYLE[c.confidence]}>confiança: {c.confidence}</span>
                  <span className={FP_STYLE[c.falsePositive]}>falso positivo: {c.falsePositive}</span>
                </div>
                <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                  {c.criteria.map((k) => (
                    <li key={k} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-primary" />
                      <span>{k}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 border-t border-border pt-3">
                  <div className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground">
                    Verificações determinísticas (sem IA)
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-muted-foreground">
                    {c.deterministic.map((d) => (
                      <li key={d} className="flex gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                        <span className="font-mono">{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="mt-3 border-t border-border pt-3">
                  <div className="text-[10px] font-mono uppercase tracking-wide text-muted-foreground">Referências</div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.references.map((r) => (
                      <span
                        key={r}
                        className="rounded border border-border bg-secondary/60 px-2 py-0.5 text-[11px] text-muted-foreground"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
                <p className="mt-3 border-t border-border pt-3 text-xs text-muted-foreground">
                  <strong className="text-foreground">Não coberto:</strong> {c.notCovered}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Confiança */}
        <section>
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Como ler o nível de confiança</h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {CONFIDENCE_SCALE.map((c) => (
              <div key={c.level} className="rounded-xl border border-border bg-card p-5">
                <span className={`font-mono text-xs uppercase ${CONF_STYLE[c.level]}`}>confiança {c.level}</span>
                <p className="mt-3 text-sm text-muted-foreground">{c.meaning}</p>
              </div>
            ))}
          </div>
        </section>


        {/* Severidade */}
        <section>
          <div className="flex items-center gap-2">
            <Gauge className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Como a severidade é atribuída</h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {SEVERITY_RULES.map((s) => (
              <div key={s.level} className="rounded-xl border border-border bg-card p-5">
                <span className={`inline-block rounded-md border px-2 py-0.5 text-xs font-semibold uppercase ${SEV_STYLE[s.level]}`}>
                  {s.level}
                </span>
                <p className="mt-3 text-sm text-muted-foreground">{s.when}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Fora do escopo */}
        <section>
          <div className="flex items-center gap-2">
            <Ban className="h-5 w-5 text-destructive" />
            <h2 className="text-2xl font-bold">Fora do escopo — declarado</h2>
          </div>
          <ul className="mt-5 grid gap-3 md:grid-cols-2">
            {OUT_OF_SCOPE.map((o) => (
              <li key={o} className="flex gap-2 rounded-lg border border-border bg-card/60 p-4 text-sm text-muted-foreground">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <span>{o}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Falsos positivos */}
        <section>
          <div className="flex items-center gap-2">
            <FileSearch className="h-5 w-5 text-primary" />
            <h2 className="text-2xl font-bold">Tratamento de falsos positivos</h2>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {FALSE_POSITIVE_POLICY.map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-card p-5">
                <h3 className="font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Casos auditáveis */}
        <section>
          <h2 className="text-2xl font-bold">Exemplos auditáveis em stacks diferentes</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Código de entrada completo, achados com linha e justificativa, e — igualmente importante — o que a análise{" "}
            <strong className="text-foreground">não</strong> encontra em cada caso. Copie o trecho e rode você mesmo para
            comparar.
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {AUDIT_CASES.map((c) => (
              <button
                key={c.id}
                onClick={() => setCaseId(c.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  c.id === caseId
                    ? "border-primary/60 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground hover:bg-secondary"
                }`}
              >
                {c.stack}
              </button>
            ))}
          </div>

          <div className="mt-5 grid gap-5 lg:grid-cols-2">
            <div className="min-w-0">
              <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">Entrada auditável</div>
              <CodeBlock code={audit.code} language={audit.language} filename={audit.filename} />
            </div>
            <div className="min-w-0 space-y-3">
              <div className="text-xs font-mono uppercase tracking-wide text-muted-foreground">
                Achados esperados ({audit.findings.length})
              </div>
              {audit.findings.map((f) => (
                <div key={f.title} className="rounded-xl border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase ${SEV_STYLE[f.severity]}`}>
                      {f.severity}
                    </span>
                    <span className="text-[11px] text-muted-foreground">{f.category}</span>
                    <span className="ml-auto font-mono text-[11px] text-muted-foreground">linha {f.line}</span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <strong className="text-foreground">Por quê:</strong> {f.why}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <strong className="text-foreground">Correção:</strong> {f.fix}
                  </p>
                </div>
              ))}
              <div className="rounded-xl border border-dashed border-border bg-card/40 p-4">
                <h3 className="text-sm font-semibold">O que a análise não encontra aqui</h3>
                <ul className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  {audit.misses.map((m) => (
                    <li key={m} className="flex gap-2">
                      <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-muted-foreground" />
                      <span>{m}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/60 p-6 text-center">
          <h2 className="text-xl font-bold">Confira com o seu próprio código</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-muted-foreground">
            A melhor auditoria é a sua: envie um arquivo que você já conhece e compare os achados com o que você sabe que
            existe nele.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              to="/analisar"
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90"
            >
              Rodar o Raio-X <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/exemplos"
              className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary"
            >
              Ver saídas reais
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
