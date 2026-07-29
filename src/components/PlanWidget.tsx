import { Link } from "@tanstack/react-router";
import { useSubscription } from "@/hooks/use-subscription";
import { Crown, Clock } from "lucide-react";

export default function PlanWidget() {
  const { data, plan, planDef } = useSubscription();
  const usage = data?.usage ?? [];
  const totalUsed = usage.reduce((acc, u) => acc + u.used, 0);
  const unlimited = usage.some((u) => u.limit == null);
  const totalLimit = unlimited ? null : usage.reduce((acc, u) => acc + (u.limit ?? 0), 0);
  const analysis = usage.find((u) => u.feature === "analysis");

  return (
    <Link
      to="/conta"
      className="m-3 block rounded-xl border border-sidebar-border bg-sidebar-accent/40 p-3 transition hover:bg-sidebar-accent"
    >
      <div className="flex items-center gap-2">
        <Crown className="h-4 w-4 text-primary" />
        <span className="text-sm font-semibold">Plano {planDef.name}</span>
      </div>

      {data?.trial_days_left != null && data.trial_days_left > 0 && (
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-primary">
          <Clock className="h-3 w-3" /> Teste Pro: {data.trial_days_left} dia{data.trial_days_left > 1 ? "s" : ""} restante
          {data.trial_days_left > 1 ? "s" : ""}
        </p>
      )}

      {analysis && (
        <div className="mt-2.5">
          <div className="flex justify-between text-[11px] text-sidebar-foreground/70">
            <span>Análises</span>
            <span>
              {analysis.used}/{analysis.limit ?? "∞"}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-sidebar-border">
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: analysis.limit ? `${Math.min(100, (analysis.used / analysis.limit) * 100)}%` : "100%",
              }}
            />
          </div>
        </div>
      )}

      {usage.length > 0 && (
        <p className="mt-2 text-[11px] text-sidebar-foreground/60">
          Total de IA: {totalUsed}/{totalLimit ?? "∞"} · limite aplicado por categoria
        </p>
      )}

      {plan === "free" && <p className="mt-2 text-[11px] text-primary">Fazer upgrade →</p>}
    </Link>
  );
}
