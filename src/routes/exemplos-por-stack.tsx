import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Layers, ShieldCheck } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { StackExamples } from "@/components/StackExamples";
import { AREA_COVERAGE, STACK_EXAMPLES } from "@/lib/stack-examples";

export const Route = createFileRoute("/exemplos-por-stack")({
  ssr: false,
  component: ExemplosPorStack,
  head: () => ({
    meta: [
      { title: "Exemplos reproduzíveis por stack · Arsenal Tech" },
      {
        name: "description",
        content:
          "Casos completos em Node, Django, Go, Spring Boot, Next.js e CI/CD: entrada integral, achados com arquivo e linha, severidade e saída completa da análise.",
      },
      { property: "og:title", content: "Exemplos reproduzíveis por stack · Arsenal Tech" },
      {
        property: "og:description",
        content:
          "Backend, autenticação, banco, testes, build e vulnerabilidades complexas — com entrada e saída completas em cada stack.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function ExemplosPorStack() {
  const totalFindings = STACK_EXAMPLES.reduce((acc, e) => acc + e.findings.length, 0);

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
        <section>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
            <Layers className="h-3.5 w-3.5 text-primary" /> {STACK_EXAMPLES.length} casos · {totalFindings} achados
          </span>
          <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Exemplos reproduzíveis por stack</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            Um hook de React não comprova amplitude técnica. Aqui estão casos <strong className="text-foreground">full-stack</strong>{" "}
            com backend, autenticação, banco de dados, testes, build e vulnerabilidades encadeadas — cada um com{" "}
            <strong className="text-foreground">todos os arquivos de entrada</strong>, os achados com arquivo, linha e
            severidade, e a <strong className="text-foreground">saída integral</strong> devolvida pela plataforma.
            Copie os arquivos, zipe e reenvie no Raio-X para reproduzir.
          </p>
        </section>

        <section>
          <StackExamples />
        </section>

        <section>
          <h2 className="text-2xl font-bold">Cobertura por área técnica</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Cada área abaixo aparece em pelo menos um caso auditável desta página.
          </p>
          <div className="mt-6 overflow-hidden rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/50 text-xs uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Área</th>
                  <th className="px-4 py-3 font-medium">Demonstrada em</th>
                </tr>
              </thead>
              <tbody>
                {AREA_COVERAGE.map((row) => (
                  <tr key={row.area} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{row.area}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.cases.join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/metodologia"
            className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/50"
          >
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h3 className="mt-3 font-semibold group-hover:text-primary">Metodologia da análise</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Critérios de cada categoria, regras de severidade, itens fora do escopo e política de falsos positivos.
            </p>
          </Link>
          <Link
            to="/exemplo-projeto"
            className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/50"
          >
            <Layers className="h-5 w-5 text-primary" />
            <h3 className="mt-3 font-semibold group-hover:text-primary">Monorepo analisado ao vivo</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              Grafo real de imports, dependências obsoletas, configurações e pacotes cruzados processados no navegador.
            </p>
          </Link>
        </section>

        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-xl font-bold">Reproduza com o seu próprio projeto</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Envie um .zip no Raio-X e compare o resultado com estes casos. A profundidade Profunda ativa o mapa
            contextual do projeto antes da análise.
          </p>
          <Link
            to="/analisar"
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Abrir o Raio-X <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
    </div>
  );
}
