import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { ArrowRight, FolderTree, Gauge, ShieldQuestion } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import ProjectMap from "@/components/ProjectMap";
import CompatibilityMatrix from "@/components/CompatibilityMatrix";
import { buildProjectGraph, type Depth } from "@/lib/project-graph";
import { DEMO_EXCLUSIONS, DEMO_FILES } from "@/lib/demo-project";
import { PLANS, PLAN_ORDER } from "@/lib/plans";

export const Route = createFileRoute("/exemplo-projeto")({
  ssr: false,
  component: ExemploProjeto,
  head: () => ({
    meta: [
      { title: "Exemplo de análise contextual de projeto completo · Arsenal Tech" },
      {
        name: "description",
        content:
          "Monorepo de exemplo analisado ao vivo: rastreamento entre arquivos, dependências obsoletas, configurações, rotas, exclusões e profundidade da análise.",
      },
      { property: "og:title", content: "Exemplo de análise contextual de projeto completo · Arsenal Tech" },
      {
        property: "og:description",
        content: "Veja o mapa contextual real de um monorepo com apps, pacote compartilhado e serviço Python.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function ExemploProjeto() {
  const [depth, setDepth] = useState<Depth>("profunda");
  const graph = useMemo(() => buildProjectGraph(DEMO_FILES, DEMO_EXCLUSIONS, depth), [depth]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto max-w-5xl space-y-8 px-4 py-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">Exemplo de projeto completo analisado</h1>
          <p className="text-muted-foreground">
            Este é um monorepo real de demonstração (<span className="font-mono text-foreground">apps/web</span>,{" "}
            <span className="font-mono text-foreground">packages/ui</span> e{" "}
            <span className="font-mono text-foreground">services/api</span> em Python) processado ao vivo, no seu
            navegador, pelo <strong className="text-foreground">mesmo analisador estático</strong> que roda antes da IA
            no Raio-X. Nada aqui é texto ilustrativo: o mapa abaixo é o resultado de ler os imports, os manifestos de
            dependências e os arquivos de configuração do projeto.
          </p>
        </header>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <FolderTree className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Estrutura enviada ({DEMO_FILES.length} arquivos)</h2>
          </div>
          <ul className="grid gap-1 text-xs font-mono text-muted-foreground md:grid-cols-2">
            {DEMO_FILES.map((f) => (
              <li key={f.path} className="rounded-md bg-input/40 px-2 py-1">
                {f.path}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-2 flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Profundidade da análise</h2>
          </div>
          <div className="mb-2 flex gap-2">
            {(["superficial", "profunda"] as Depth[]).map((d) => (
              <button
                key={d}
                onClick={() => setDepth(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                  depth === d ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"
                }`}
              >
                {d === "superficial" ? "Superficial" : "Profunda"}
              </button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            {depth === "superficial"
              ? "Superficial: ignora testes, mocks e stories, e prioriza os arquivos mais conectados. Mais rápida e barata em cota, indicada para projetos grandes."
              : "Profunda: percorre todos os arquivos de código enviados, resolve os imports relativos e de workspace, e envia o contexto completo para o Raio-X."}
          </p>
        </section>

        <ProjectMap graph={graph} />

        <section className="rounded-xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <ShieldQuestion className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">O que este exemplo comprova</h2>
          </div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>
              <strong className="text-foreground">Rastreamento entre arquivos:</strong>{" "}
              <span className="font-mono">App.tsx</span> puxa hooks, páginas e utilitários; a página{" "}
              <span className="font-mono">LegacyReport.tsx</span> aparece como órfã porque nenhum arquivo a importa; e o
              import de <span className="font-mono">shared/telemetry</span> aparece como não resolvido, pois o caminho
              não existe no .zip.
            </li>
            <li>
              <strong className="text-foreground">Dependências:</strong> React 17 e axios 0.21.1 são sinalizados como
              versões antigas, <span className="font-mono">lodash: "*"</span> como versão solta, e{" "}
              <span className="font-mono">pandas</span> como declarada e nunca importada.
            </li>
            <li>
              <strong className="text-foreground">Configurações e rotas:</strong> tsconfig, turbo.json,
              pnpm-workspace.yaml, Dockerfile e o workflow de CI são reconhecidos e categorizados; pontos de entrada
              (<span className="font-mono">main.tsx</span>, <span className="font-mono">main.py</span>) são listados
              separadamente.
            </li>
            <li>
              <strong className="text-foreground">Monorepo:</strong> os workspaces são lidos do manifesto raiz, cada
              pacote é contabilizado e as dependências entre pacotes (<span className="font-mono">@acme/web → @acme/ui</span>)
              aparecem como arestas cruzadas.
            </li>
            <li>
              <strong className="text-foreground">Exclusões:</strong> node_modules, dist, .env, lockfile, binários e
              relatórios de cobertura ficam de fora — e isso é listado explicitamente, não presumido.
            </li>
          </ul>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-3 font-semibold">Limites por plano para projetos completos</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-3 py-2 font-medium">Plano</th>
                  <th className="px-3 py-2 font-medium">Tamanho do .zip</th>
                  <th className="px-3 py-2 font-medium">Arquivos por envio</th>
                  <th className="px-3 py-2 font-medium">Código colado</th>
                </tr>
              </thead>
              <tbody>
                {PLAN_ORDER.map((id) => {
                  const p = PLANS[id];
                  return (
                    <tr key={id} className="border-b border-border/60 last:border-0">
                      <td className="px-3 py-2 font-semibold">{p.name}</td>
                      <td className="px-3 py-2 text-muted-foreground">até {p.upload.maxMb} MB</td>
                      <td className="px-3 py-2 text-muted-foreground">até {p.upload.maxFiles.toLocaleString("pt-BR")}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {p.maxSnippetChars.toLocaleString("pt-BR")} caracteres
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Arquivos excluídos (node_modules, builds, binários, .env) não contam para o limite de arquivos: a contagem é
            feita depois da filtragem.
          </p>
        </section>

        <CompatibilityMatrix />

        <div className="flex flex-wrap gap-3">
          <Link
            to="/analisar"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Analisar meu projeto <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/metodologia"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
          >
            Ver metodologia técnica
          </Link>
        </div>
      </main>
    </div>
  );
}
