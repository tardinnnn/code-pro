import { createFileRoute, Link } from "@tanstack/react-router";
import { Crown, Clock, CalendarDays } from "lucide-react";
import { useSubscription } from "@/hooks/use-subscription";
import { FEATURE_LABEL, formatBRL, PLANS, type Feature } from "@/lib/plans";

export const Route = createFileRoute("/_authenticated/conta")({
  component: Conta,
  head: () => ({
    meta: [
      { title: "Minha conta · Arsenal Tech" },
      { name: "description", content: "Veja seu plano, consumo mensal e gerencie sua assinatura do Arsenal Tech." },
      { property: "og:title", content: "Minha conta · Arsenal Tech" },
      { property: "og:description", content: "Plano, consumo mensal e assinatura." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

const STATUS_LABEL: Record<string, string> = {
  trialing: "Em período de teste",
  active: "Ativa",
  canceled: "Cancelada",
  expired: "Expirada",
  past_due: "Pagamento pendente",
  free: "Plano gratuito",
};

function Conta() {
  const { data, isLoading, planDef } = useSubscription();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Minha conta</h1>
        <p className="mt-2 text-muted-foreground">Assinatura, consumo do mês e limites do seu plano.</p>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-primary" />
              <span className="text-xl font-bold">Plano {planDef.name}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {STATUS_LABEL[data?.status ?? "free"] ?? data?.status}
              {planDef.monthly > 0 && ` · ${formatBRL(planDef.monthly)}/mês`}
            </p>
          </div>
          <Link
            to="/planos"
            className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            {data?.plan === "premium" ? "Ver planos" : "Fazer upgrade"}
          </Link>
        </div>

        {data?.trial_days_left != null && data.trial_days_left > 0 && (
          <p className="mt-4 flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary">
            <Clock className="h-4 w-4" /> Seu teste Pro termina em {data.trial_days_left} dia
            {data.trial_days_left > 1 ? "s" : ""}. Depois disso sua conta passa para o plano Free.
          </p>
        )}

        {data?.current_period_end && (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            <CalendarDays className="h-4 w-4" />
            {data.cancel_at_period_end ? "Acesso até" : "Próxima renovação em"}{" "}
            {new Date(data.current_period_end).toLocaleDateString("pt-BR")}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-border bg-card p-6">
        <h2 className="text-lg font-semibold">Consumo deste mês</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Renova em {data ? new Date(data.period_resets_at).toLocaleDateString("pt-BR") : "—"}
        </p>

        <div className="mt-5 space-y-4">
          {isLoading && <p className="text-sm text-muted-foreground">Carregando...</p>}
          {data?.usage.map((u) => {
            const pct = u.limit ? Math.min(100, (u.used / u.limit) * 100) : 0;
            return (
              <div key={u.feature}>
                <div className="flex justify-between text-sm">
                  <span>{FEATURE_LABEL[u.feature as Feature]}</span>
                  <span className="text-muted-foreground">
                    {u.used} / {u.limit ?? "ilimitado"}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={`h-full rounded-full ${pct >= 100 ? "bg-destructive" : "bg-primary"}`}
                    style={{ width: u.limit ? `${pct}%` : "100%" }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        <h2 className="text-lg font-semibold text-foreground">Upload de projetos</h2>
        <p className="mt-2">
          No plano {planDef.name} você pode enviar arquivos .zip de até <strong>{PLANS[planDef.id].upload.maxMb} MB</strong> com
          até <strong>{PLANS[planDef.id].upload.maxFiles} arquivos</strong> de código.
        </p>
      </div>
    </div>
  );
}
