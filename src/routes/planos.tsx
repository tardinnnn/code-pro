import { createFileRoute } from "@tanstack/react-router";
import { Check, Info } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import { PLANS, PLAN_ORDER, formatBRL, type PlanDef } from "@/lib/plans";

export const Route = createFileRoute("/planos")({
  component: Planos,
  head: () => ({
    meta: [
      { title: "Planos e limites · Arsenal Tech" },
      {
        name: "description",
        content:
          "Catálogo de planos do Arsenal Tech (Free, Pro e Premium) e limites de uso por plano. Nesta implantação pessoal não há checkout ativo.",
      },
      { property: "og:title", content: "Planos e limites · Arsenal Tech" },
      {
        property: "og:description",
        content: "Limites de análises, uploads, requisições de IA e publicação no GitHub por plano.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function limitText(plan: PlanDef) {
  const rows: Array<[string, string]> = [
    ["Upload por envio", `até ${plan.upload.maxMb} MB · ${plan.upload.maxFiles} arquivos`],
    ["Código colado", `até ${plan.maxSnippetChars.toLocaleString("pt-BR")} caracteres`],
    ["Requisições de IA/mês", plan.aiRequests === null ? "ilimitado" : String(plan.aiRequests)],
    [
      "Análises / questões / pesquisas / Git Doctor / quizzes",
      Object.values(plan.limits)
        .map((v) => (v === null ? "∞" : String(v)))
        .join(" · "),
    ],
    ["Publicar no GitHub", plan.github ? (plan.repos === null ? "repositórios ilimitados" : `até ${plan.repos} repo(s)/mês`) : "não incluído"],
  ];
  return rows;
}

function Planos() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl space-y-10 px-6 py-12">
        <section>
          <h1 className="text-4xl font-bold">Planos e limites</h1>
          <p className="mt-3 max-w-3xl text-muted-foreground">
            O catálogo abaixo registra os limites por plano do produto. Ele vale como referência do que cada plano{" "}
            <strong className="text-foreground">incluiria</strong> quando a cobrança for ativada.
          </p>
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-primary/40 bg-primary/10 p-4 text-sm leading-6">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <p>
              <strong className="text-foreground">Nesta implantação não há checkout nem cobrança ativa.</strong> O
              endereço opera em modo pessoal, sem login: os limites exibidos nas telas de envio são os do plano
              Premium (upload de até {PLANS.premium.upload.maxMb} MB e {PLANS.premium.upload.maxFiles} arquivos).
              Nenhum valor é cobrado aqui.
            </p>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3" aria-label="Comparação de planos">
          {PLAN_ORDER.map((id) => {
            const plan = PLANS[id];
            const current = id === "premium";
            return (
              <article
                key={id}
                className={`flex flex-col rounded-xl border bg-card p-6 ${current ? "border-primary/60 ring-1 ring-primary/40" : "border-border"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  {current && (
                    <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-mono text-primary">
                      implantação atual
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{plan.tagline}</p>

                <p className="mt-5">
                  <span className="text-3xl font-bold">{plan.monthly === 0 ? "Grátis" : formatBRL(plan.monthly)}</span>
                  {plan.monthly > 0 && <span className="text-sm text-muted-foreground">/mês</span>}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {plan.yearly === 0 ? "sem custo" : `${formatBRL(plan.yearly)} no plano anual`}
                </p>

                <ul className="mt-5 space-y-2 text-sm">
                  {plan.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                <dl className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
                  {limitText(plan).map(([term, def]) => (
                    <div key={term} className="flex items-start justify-between gap-3">
                      <dt className="text-muted-foreground">{term}</dt>
                      <dd className="text-right font-medium">{def}</dd>
                    </div>
                  ))}
                </dl>

                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  title="Checkout não ativo nesta implantação"
                  className="mt-6 w-full cursor-not-allowed rounded-lg border border-border px-4 py-2.5 text-sm font-semibold text-muted-foreground opacity-70"
                >
                  Checkout não ativo
                </button>
              </article>
            );
          })}
        </section>

        <section className="rounded-xl border border-border bg-card p-6 text-sm leading-7 text-muted-foreground">
          <h2 className="text-base font-semibold text-foreground">Como os limites se aplicam hoje</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5">
            <li>Sem contas individuais neste endereço: não há cadastro, login, trial nem cobrança.</li>
            <li>Uploads seguem os limites exibidos na tela de análise (plano Premium liberado nesta implantação).</li>
            <li>Conteúdo gerado (verbetes e questões) é público; o código bruto enviado não é publicado.</li>
            <li>Quando a cobrança for ativada, esta página passa a mostrar o checkout e os limites por conta.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}
