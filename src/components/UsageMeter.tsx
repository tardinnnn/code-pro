import { useSubscription } from "@/hooks/use-subscription";
import { FEATURE_LABEL, PLANS, type Feature } from "@/lib/plans";
import { Gauge, Info } from "lucide-react";

/**
 * Contador único de consumo, detalhado por categoria.
 * Deixa explícito que o bloqueio acontece por categoria — o total é só a soma.
 */
export default function UsageMeter({ compact = false }: { compact?: boolean }) {
  const { data, isLoading, planDef } = useSubscription();

  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando consumo...</p>;
  if (!data) return null;

  const usage = data.usage;
  const totalUsed = usage.reduce((acc, u) => acc + u.used, 0);
  const unlimited = usage.some((u) => u.limit == null) || planDef.aiRequests == null;
  const totalLimit = unlimited ? null : usage.reduce((acc, u) => acc + (u.limit ?? 0), 0);
  const totalPct = totalLimit ? Math.min(100, (totalUsed / totalLimit) * 100) : 0;

  const blocked = usage.filter((u) => u.limit != null && u.used >= u.limit);

  return (
    <div className="space-y-5">
      <div>
        <div className="flex items-end justify-between gap-3">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-primary" />
            <span className="font-semibold">Requisições de IA usadas neste mês</span>
          </div>
          <span className="font-mono text-sm text-muted-foreground">
            {totalUsed} / {totalLimit ?? "ilimitado"}
          </span>
        </div>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-secondary">
          <div
            className={`h-full rounded-full ${totalPct >= 100 ? "bg-destructive" : "bg-primary"}`}
            style={{ width: totalLimit ? `${totalPct}%` : "100%" }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Este total é apenas a soma das categorias abaixo. <strong className="text-foreground">Ele não bloqueia nada por si só</strong> —
          o que libera ou impede cada ação é sempre a cota da categoria correspondente.
        </p>
      </div>

      <div className="space-y-3">
        {usage.map((u) => {
          const pct = u.limit ? Math.min(100, (u.used / u.limit) * 100) : 0;
          const isBlocked = u.limit != null && u.used >= u.limit;
          return (
            <div key={u.feature}>
              <div className="flex justify-between text-sm">
                <span className={isBlocked ? "font-medium text-destructive" : ""}>
                  {FEATURE_LABEL[u.feature as Feature]}
                </span>
                <span className="font-mono text-xs text-muted-foreground">
                  {u.used} / {u.limit ?? "ilimitado"}
                  {u.limit != null && !isBlocked && ` · restam ${u.limit - u.used}`}
                  {isBlocked && " · esgotada"}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                <div
                  className={`h-full rounded-full ${isBlocked ? "bg-destructive" : "bg-primary"}`}
                  style={{ width: u.limit ? `${pct}%` : "100%" }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {blocked.length > 0 && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Cota esgotada em: {blocked.map((b) => FEATURE_LABEL[b.feature as Feature]).join(", ")}. As demais categorias
          continuam funcionando normalmente até o dia {new Date(data.period_resets_at).toLocaleDateString("pt-BR")}.
        </p>
      )}

      {!compact && (
        <div className="rounded-lg border border-border bg-secondary/30 p-4 text-sm text-muted-foreground">
          <p className="flex items-center gap-2 font-semibold text-foreground">
            <Info className="h-4 w-4 text-primary" /> Como funciona a precedência dos limites
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 leading-7">
            <li>
              Cada ação consome <strong>1 requisição da sua categoria</strong> (análise, questões, pesquisa, Git Doctor ou
              estudo dirigido).
            </li>
            <li>
              A verificação é feita <strong>somente contra a cota daquela categoria</strong>. Não existe um segundo limite
              global sendo checado.
            </li>
            <li>
              Cotas não se transferem entre categorias: sobrar pesquisa não aumenta o número de análises.
            </li>
            <li>Tudo zera na virada do mês, no dia 1º.</li>
          </ol>
          <p className="mt-3 font-semibold text-foreground">Exemplos no plano {planDef.name}</p>
          <ul className="mt-1 list-disc space-y-1.5 pl-5 leading-7">
            <li>
              Usou todas as análises e ainda tem pesquisas: <strong>análises ficam bloqueadas</strong>, pesquisas, questões e
              Git Doctor continuam liberados.
            </li>
            <li>
              Somou muitas requisições no total, mas nenhuma categoria esgotou:{" "}
              <strong>nada é bloqueado</strong> — o total é só um indicador.
            </li>
            <li>
              Precisa de mais análises sem esperar o mês virar: a saída é fazer upgrade de plano, não realocar cotas.
            </li>
          </ul>
        </div>
      )}
    </div>
  );
}
