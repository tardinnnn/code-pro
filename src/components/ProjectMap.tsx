import { useMemo, useState } from "react";
import {
  Network,
  Package,
  Settings2,
  EyeOff,
  Boxes,
  AlertTriangle,
  FileWarning,
  ArrowRight,
} from "lucide-react";
import type { ProjectGraph } from "@/lib/project-graph";

function Card({
  icon: Icon,
  title,
  count,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="mb-3 flex items-center gap-2">
        <Icon className="h-4 w-4 text-primary" />
        <h4 className="text-sm font-semibold">{title}</h4>
        {typeof count === "number" && (
          <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 font-mono text-xs">{count}</span>
        )}
      </div>
      {children}
    </div>
  );
}

function List({ items, empty }: { items: React.ReactNode[]; empty: string }) {
  if (!items.length) return <p className="text-xs text-muted-foreground">{empty}</p>;
  return (
    <ul className="max-h-48 space-y-1 overflow-auto text-xs">
      {items.map((it, i) => (
        <li key={i} className="rounded-md bg-input/40 px-2 py-1 font-mono text-muted-foreground">
          {it}
        </li>
      ))}
    </ul>
  );
}

export default function ProjectMap({ graph }: { graph: ProjectGraph }) {
  const [tab, setTab] = useState<"arquivos" | "dependencias" | "config" | "monorepo" | "exclusoes">("arquivos");

  const warnDeps = useMemo(() => graph.dependencies.filter((d) => d.warning), [graph.dependencies]);

  const tabs = [
    { id: "arquivos", label: "Rastreamento de arquivos", icon: Network },
    { id: "dependencias", label: "Dependências", icon: Package },
    { id: "config", label: "Configurações", icon: Settings2 },
    { id: "monorepo", label: "Monorepo", icon: Boxes },
    { id: "exclusoes", label: "Exclusões", icon: EyeOff },
  ] as const;

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Network className="h-4 w-4 text-primary" />
        <h3 className="font-semibold">Mapa contextual do projeto</h3>
        <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-xs">
          {graph.totalFiles} arquivos · {graph.edges.length} relações
        </span>
        <span className="rounded-full border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs text-primary">
          análise {graph.depth}
        </span>
      </div>

      <p className="text-sm text-muted-foreground">
        Este mapa é <strong className="text-foreground">estático e determinístico</strong>: ele lê os imports/exports,
        os manifestos de dependências e os arquivos de configuração do .zip antes de qualquer chamada de IA. O resultado
        abaixo é enviado junto com o código para que o Raio-X entenda o projeto como um todo, não arquivo por arquivo.
      </p>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
              tab === t.id ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"
            }`}
          >
            <t.icon className="h-3.5 w-3.5" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "arquivos" && (
        <div className="grid gap-3 md:grid-cols-2">
          <Card icon={Network} title="Arquivos mais importados (hubs)" count={graph.hubs.length}>
            <List
              items={graph.hubs.map((h) => `${h.path} — ${h.incoming} entrada(s), ${h.outgoing} saída(s)`)}
              empty="Nenhuma relação interna encontrada entre os arquivos enviados."
            />
          </Card>
          <Card icon={ArrowRight} title="Entradas e rotas detectadas" count={graph.entryPoints.length}>
            <List items={graph.entryPoints} empty="Nenhum ponto de entrada padrão identificado." />
          </Card>
          <Card icon={FileWarning} title="Arquivos possivelmente redundantes" count={graph.orphans.length}>
            <List
              items={graph.orphans}
              empty="Todos os arquivos de código são alcançados por algum import ou são entradas."
            />
            <p className="mt-2 text-xs text-muted-foreground">
              Órfão = nenhum outro arquivo do .zip o importa. Pode ser código morto — ou algo carregado
              dinamicamente/por convenção. Revise antes de apagar.
            </p>
          </Card>
          <Card icon={AlertTriangle} title="Imports não resolvidos" count={graph.unresolved.length}>
            <List
              items={graph.unresolved.map((u) => `${u.from} → ${u.specifier}`)}
              empty="Todos os imports relativos apontam para arquivos presentes no .zip."
            />
          </Card>
        </div>
      )}

      {tab === "dependencias" && (
        <div className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2">
            <Card icon={AlertTriangle} title="Versões obsoletas ou arriscadas" count={warnDeps.length}>
              <List
                items={warnDeps.map((d) => `${d.name}@${d.version} — ${d.warning}`)}
                empty="Nenhuma versão obsoleta ou solta (*/latest) encontrada nos manifestos."
              />
            </Card>
            <Card icon={Package} title="Declaradas e nunca importadas" count={graph.unusedDependencies.length}>
              <List
                items={graph.unusedDependencies}
                empty="Todas as dependências de runtime aparecem em algum import."
              />
              <p className="mt-2 text-xs text-muted-foreground">
                Baseado nos imports dos arquivos enviados. Dependências usadas só em scripts, plugins de build ou
                arquivos fora do .zip podem aparecer aqui.
              </p>
            </Card>
          </div>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[640px] text-xs">
              <thead className="bg-secondary/40 text-left text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Dependência</th>
                  <th className="px-3 py-2 font-medium">Versão</th>
                  <th className="px-3 py-2 font-medium">Tipo</th>
                  <th className="px-3 py-2 font-medium">Declarada em</th>
                  <th className="px-3 py-2 font-medium">Usada no código</th>
                </tr>
              </thead>
              <tbody>
                {graph.dependencies.slice(0, 120).map((d, i) => (
                  <tr key={`${d.declaredIn}-${d.name}-${i}`} className="border-t border-border/60">
                    <td className="px-3 py-1.5 font-mono">{d.name}</td>
                    <td className="px-3 py-1.5 font-mono text-muted-foreground">{d.version}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{d.kind}</td>
                    <td className="px-3 py-1.5 font-mono text-muted-foreground">{d.declaredIn}</td>
                    <td className="px-3 py-1.5">{d.used ? "sim" : "não detectada"}</td>
                  </tr>
                ))}
                {!graph.dependencies.length && (
                  <tr>
                    <td colSpan={5} className="px-3 py-3 text-muted-foreground">
                      Nenhum manifesto de dependências (package.json, requirements.txt, go.mod…) foi encontrado no .zip.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">
            <strong className="text-foreground">Transitivas:</strong> lemos apenas o que está declarado nos manifestos
            enviados. Sem lockfile resolvido nem instalação, a árvore transitiva completa não é reconstruída — incluímos
            o lockfile no .zip apenas como texto.
          </p>
        </div>
      )}

      {tab === "config" && (
        <Card icon={Settings2} title="Configurações reconhecidas" count={graph.configs.length}>
          <ul className="grid gap-2 md:grid-cols-2">
            {graph.configs.map((c) => (
              <li key={c.path} className="rounded-lg border border-border bg-input/30 px-3 py-2 text-xs">
                <span className="font-mono text-foreground">{c.path}</span>
                <span className="ml-2 rounded-full bg-secondary px-2 py-0.5">{c.category}</span>
                <span className="mt-1 block text-muted-foreground">{c.detail}</span>
              </li>
            ))}
            {!graph.configs.length && (
              <li className="text-xs text-muted-foreground">Nenhum arquivo de configuração conhecido no .zip.</li>
            )}
          </ul>
        </Card>
      )}

      {tab === "monorepo" && (
        <div className="space-y-3">
          <Card icon={Boxes} title="Estrutura detectada">
            {graph.monorepo.isMonorepo ? (
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>
                  <strong className="text-foreground">Ferramenta:</strong> {graph.monorepo.tool ?? "múltiplos manifestos"}
                </p>
                {graph.monorepo.patterns.length > 0 && (
                  <p>
                    <strong className="text-foreground">Padrões de workspace:</strong>{" "}
                    <span className="font-mono">{graph.monorepo.patterns.join(", ")}</span>
                  </p>
                )}
                <ul className="space-y-1">
                  {graph.monorepo.packages.map((p) => (
                    <li key={p.manifest} className="rounded-md bg-input/40 px-2 py-1 font-mono">
                      {p.name} · {p.dir} · {p.fileCount} arquivos
                      {p.internalDeps.length > 0 && ` · depende de ${p.internalDeps.join(", ")}`}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Projeto de pacote único: apenas um manifesto na raiz e nenhuma declaração de workspaces.
              </p>
            )}
          </Card>
          <Card icon={ArrowRight} title="Dependências entre sub-projetos" count={graph.monorepo.crossPackageEdges.length}>
            <List
              items={graph.monorepo.crossPackageEdges.map((c) => `${c.from} → ${c.to} (via ${c.via})`)}
              empty="Nenhum import cruzado entre pacotes foi encontrado nos arquivos enviados."
            />
          </Card>
        </div>
      )}

      {tab === "exclusoes" && (
        <Card icon={EyeOff} title="O que ficou de fora da análise" count={graph.exclusions.length}>
          <List
            items={graph.exclusions.slice(0, 200).map((e) => `${e.path} — ${e.reason}`)}
            empty="Nada foi excluído: todos os arquivos do .zip entraram na análise."
          />
        </Card>
      )}

      <ul className="space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
        {graph.notes.map((n, i) => (
          <li key={i}>• {n}</li>
        ))}
      </ul>
    </div>
  );
}
