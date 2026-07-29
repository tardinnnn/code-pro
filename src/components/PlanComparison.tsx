import { Fragment } from "react";
import { Check, Minus, Infinity as InfinityIcon } from "lucide-react";
import { PLANS, PLAN_ORDER, FEATURE_LABEL, formatBRL, type PlanId, type Feature } from "@/lib/plans";

type Cell = string | boolean;

function CellView({ value, muted }: { value: Cell; muted?: boolean }) {
  if (value === true) return <Check className="mx-auto h-4 w-4 text-primary" aria-label="incluído" />;
  if (value === false) return <Minus className="mx-auto h-4 w-4 text-muted-foreground" aria-label="não incluído" />;
  if (value === "ilimitado")
    return (
      <span className="inline-flex items-center gap-1 font-semibold text-primary">
        <InfinityIcon className="h-4 w-4" /> ilimitado
      </span>
    );
  return <span className={muted ? "text-muted-foreground" : "font-medium"}>{value}</span>;
}

function quota(v: number | null, suffix = "/mês") {
  return v === null ? "ilimitado" : `${v}${suffix}`;
}

interface Row {
  group: string;
  label: string;
  hint?: string;
  values: Record<PlanId, Cell>;
}

function buildRows(): Row[] {
  const v = (fn: (id: PlanId) => Cell) =>
    Object.fromEntries(PLAN_ORDER.map((id) => [id, fn(id)])) as Record<PlanId, Cell>;

  const featureRows: Row[] = (Object.keys(FEATURE_LABEL) as Feature[]).map((f) => ({
    group: "Cotas mensais",
    label: FEATURE_LABEL[f],
    hint:
      f === "analysis"
        ? "Cada envio de snippet ou .zip para o Raio-X conta uma análise."
        : f === "git_doctor"
          ? "Diagnóstico de erros de Git e mensagens do terminal."
          : undefined,
    values: v((id) => quota(PLANS[id].limits[f])),
  }));

  return [
    {
      group: "Recursos",
      label: "Raio-X do código (explicação linha a linha)",
      values: v(() => true),
    },
    {
      group: "Recursos",
      label: "Análise de segurança e bugs",
      hint: "Chaves expostas, CORS, loops, imports mortos e refactor lado a lado.",
      values: v(() => true),
    },
    {
      group: "Recursos",
      label: "Dicionário global de erros e conceitos",
      hint: "Leitura livre, inclusive sem conta.",
      values: v(() => true),
    },
    {
      group: "Recursos",
      label: "Desafios e questões práticas",
      values: v(() => true),
    },
    {
      group: "Recursos",
      label: "Publicar no GitHub (repo novo ou existente, branch, diff e Pull Request)",
      hint: "Commits ilimitados na branch que você escolher, com diff preview antes de escrever. Requer sua própria conta GitHub (gratuita) — a conta e o token são seus e não fazem parte da assinatura.",
      values: v((id) => PLANS[id].github),
    },
    ...featureRows,
    {
      group: "Cotas mensais",
      label: "Total teórico de requisições de IA",
      hint: "Valor informativo: é apenas a soma das cotas acima, não um limite separado. Só as cotas por categoria bloqueiam o uso.",
      values: v((id) => quota(PLANS[id].aiRequests)),
    },

    {
      group: "Cotas mensais",
      label: "Repositórios criados",
      values: v((id) => {
        const r = PLANS[id].repos;
        if (r === false) return false;
        return quota(r, "");
      }),
    },
    {
      group: "Limites técnicos",
      label: "Tamanho máximo do .zip",
      values: v((id) => `${PLANS[id].upload.maxMb} MB`),
    },
    {
      group: "Limites técnicos",
      label: "Arquivos por .zip",
      values: v((id) => `${PLANS[id].upload.maxFiles} arquivos`),
    },
    {
      group: "Limites técnicos",
      label: "Código colado por análise",
      values: v((id) => `${(PLANS[id].maxSnippetChars / 1000).toFixed(0)} mil caracteres`),
    },
    {
      group: "Limites técnicos",
      label: "Reset das cotas",
      values: v(() => "todo dia 1º (mês-calendário)"),
    },
    {
      group: "Depois do teste de 7 dias",
      label: "O que acontece ao fim do trial",
      values: v((id) =>
        id === "free"
          ? "você cai automaticamente para o Free — sem cobrança e sem cartão"
          : "só se você assinar; a cobrança começa na assinatura",
      ),
    },
    {
      group: "Depois do teste de 7 dias",
      label: "Histórico, dicionário e questões criados no trial",
      hint: "Nada é apagado ao voltar para o Free.",
      values: v(() => "mantidos"),
    },
    {
      group: "Depois do teste de 7 dias",
      label: "Publicação no GitHub após o trial",
      values: v((id) => (id === "free" ? "bloqueada (token continua salvo)" : "liberada")),
    },
  ];
}

export function PlanComparison({ compactHeading = false }: { compactHeading?: boolean }) {
  const rows = buildRows();
  const groups = [...new Set(rows.map((r) => r.group))];

  return (
    <div>
      <div className={compactHeading ? "text-center" : "text-center"}>
        <h2 className="text-2xl font-bold sm:text-3xl">Compare os limites técnicos</h2>
        <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-muted-foreground">
          Todo novo cadastro começa com <strong>7 dias de Pro, sem cartão</strong>. Ao fim do teste, a conta passa
          automaticamente para o Free com os limites da coluna Free — nada é cobrado e nada é apagado.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {PLAN_ORDER.map((id) => {
          const p = PLANS[id];
          return (
            <div key={id} className={`rounded-xl border p-5 ${id === "pro" ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
              <p className="text-sm font-semibold">{p.name}</p>
              <p className="mt-2 text-3xl font-bold">
                {p.monthly === 0 ? "R$ 0" : formatBRL(p.monthly)}
                {p.monthly > 0 && <span className="text-sm font-normal text-muted-foreground">/mês</span>}
              </p>
              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                {p.yearly === 0
                  ? "Gratuito para sempre, sem cartão"
                  : `ou ${formatBRL(p.yearly)}/ano (equivale a ${formatBRL(Math.round(p.yearly / 12))}/mês — 2 meses grátis)`}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">Valores em reais (BRL), impostos incluídos.</p>
            </div>
          );
        })}
      </div>

      <div className="mt-8 overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="w-[38%] px-5 py-4 text-left font-semibold">Recurso / limite</th>
              {PLAN_ORDER.map((id) => (
                <th key={id} className={`px-5 py-4 text-center font-semibold ${id === "pro" ? "text-primary" : ""}`}>
                  {PLANS[id].name}
                  <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                    {PLANS[id].monthly === 0 ? "R$ 0" : `${formatBRL(PLANS[id].monthly)}/mês`}
                  </span>
                  <span className="block text-[11px] font-normal text-muted-foreground">
                    {PLANS[id].yearly === 0 ? "sem cartão" : `${formatBRL(PLANS[id].yearly)}/ano`}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {groups.map((g) => (
              <Fragment key={g}>
                <tr className="bg-secondary/40">
                  <td colSpan={PLAN_ORDER.length + 1} className="px-5 py-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {g}
                  </td>
                </tr>
                {rows
                  .filter((r) => r.group === g)
                  .map((r) => (
                    <tr key={r.label} className="border-t border-border/60">
                      <td className="px-5 py-3.5 align-top">
                        <span className="font-medium leading-6">{r.label}</span>
                        {r.hint && <span className="mt-1 block text-xs leading-6 text-muted-foreground">{r.hint}</span>}
                      </td>
                      {PLAN_ORDER.map((id) => (
                        <td key={id} className={`px-5 py-3.5 text-center align-top ${id === "pro" ? "bg-primary/5" : ""}`}>
                          <CellView value={r.values[id]} />
                        </td>
                      ))}
                    </tr>
                  ))}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-semibold">Como as cotas são contadas (precedência)</h3>
        <p className="mt-2 text-sm leading-7 text-muted-foreground">
          Existe <strong className="text-foreground">um único limite real: a cota da categoria</strong> que você está usando.
          O número "total de requisições de IA" é apenas a soma das cotas e serve como referência de volume — ele nunca é
          verificado sozinho e nunca bloqueia uma ação.
        </p>
        <ul className="mt-3 grid gap-2.5 text-sm leading-7 text-muted-foreground sm:grid-cols-2">
          <li>
            <strong className="text-foreground">Exemplo 1 —</strong> no Free, você usou as {PLANS.free.limits.analysis} análises
            e ainda tem {PLANS.free.limits.research} pesquisas: só as análises ficam bloqueadas; pesquisas, questões e Git
            Doctor continuam funcionando.
          </li>
          <li>
            <strong className="text-foreground">Exemplo 2 —</strong> você fez 70 requisições no Free espalhadas entre
            categorias, sem esgotar nenhuma: nada é bloqueado, mesmo estando perto das {PLANS.free.aiRequests} somadas.
          </li>
          <li>
            <strong className="text-foreground">Exemplo 3 —</strong> sobrar cota em uma categoria não libera outra: as cotas
            não são transferíveis nem acumuláveis entre meses.
          </li>
          <li>
            <strong className="text-foreground">Onde acompanhar —</strong> em <em>Minha conta</em> há um contador único do mês,
            detalhado por categoria, mostrando quanto resta em cada uma e a data de reset.
          </li>
        </ul>
      </div>


      <div className="mt-8 rounded-2xl border border-border bg-card p-6">
        <h3 className="font-semibold">Condições de cobrança</h3>
        <ul className="mt-3 grid gap-2.5 text-sm leading-7 text-muted-foreground sm:grid-cols-2">
          <li><strong className="text-foreground">Moeda:</strong> reais (BRL). Impostos já inclusos no valor exibido — sem taxa surpresa no checkout.</li>
          <li><strong className="text-foreground">Periodicidade:</strong> mensal (renova a cada 30 dias) ou anual (renova a cada 12 meses, com 2 meses grátis).</li>
          <li><strong className="text-foreground">Teste:</strong> 7 dias de Pro sem cartão. Nada é cobrado e não há renovação automática ao fim do teste.</li>
          <li><strong className="text-foreground">Cancelamento:</strong> a qualquer momento em /conta, com 1 clique. Você continua com o plano pago até o fim do período já pago e depois volta ao Free.</li>
          <li><strong className="text-foreground">Troca de plano:</strong> upgrade entra em vigor na hora, com valor proporcional; downgrade entra em vigor na próxima renovação.</li>
          <li><strong className="text-foreground">Pagamento:</strong> cartão de crédito via checkout seguro do Paddle. Recibo enviado por e-mail a cada cobrança.</li>
          <li><strong className="text-foreground">Sem custos extras:</strong> o uso de IA dentro das cotas já está incluso no preço. Não vendemos créditos avulsos nem cobramos por análise.</li>
          <li><strong className="text-foreground">Não incluso:</strong> apenas a conta do GitHub, que é sua e gratuita — usada só quando você escolhe publicar um repositório.</li>
        </ul>
      </div>

      <p className="mt-4 text-center text-xs leading-6 text-muted-foreground">
        Dá para criar e validar um protótipo inteiro no Free: {PLANS.free.limits.analysis} análises, uploads de até{" "}
        {PLANS.free.upload.maxMb} MB e dicionário completo. A publicação automática no GitHub e as cotas maiores são o que
        vem no Pro.
      </p>
    </div>
  );
}
