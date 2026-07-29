import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Check, Crown, Loader2, Minus } from "lucide-react";
import { PLANS, PLAN_ORDER, FEATURE_LABEL, formatBRL, type PlanId } from "@/lib/plans";
import { createCheckout } from "@/lib/billing.functions";
import { useSubscription } from "@/hooks/use-subscription";
import { PlanComparison } from "@/components/PlanComparison";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/planos")({
  component: Planos,
  head: () => ({
    meta: [
      { title: "Planos e preços · Arsenal Tech" },
      { name: "description", content: "Escolha entre Free, Pro e Premium e domine o código gerado por IA sem limites." },
      { property: "og:title", content: "Planos e preços · Arsenal Tech" },
      { property: "og:description", content: "Free, Pro e Premium: análises de código, questões e estudos com IA." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function Planos() {
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const { data } = useSubscription();
  const checkout = useServerFn(createCheckout);

  const subscribe = useMutation({
    mutationFn: (plan: "pro" | "premium") => checkout({ data: { plan, cycle } }),
    onSuccess: (r) => {
      if (r.url) window.location.href = r.url;
      else toast.info(r.message ?? "Checkout indisponível no momento.");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Falha ao iniciar checkout"),
  });

  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl px-6 py-14">
        <div className="text-center">
          <h1 className="text-4xl font-bold">Planos do Arsenal Tech</h1>
          <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">
            Comece grátis com 7 dias de Pro, sem cartão. Depois escolha o plano que acompanha seu ritmo de estudo.
          </p>
        </div>

        <div className="mt-8 flex justify-center">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            {(["monthly", "yearly"] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCycle(c)}
                className={`rounded-lg px-5 py-2 text-sm font-medium transition ${cycle === c ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}
              >
                {c === "monthly" ? "Mensal" : "Anual (2 meses grátis)"}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLAN_ORDER.map((id) => {
            const p = PLANS[id];
            const current = data?.plan === id;
            const price = cycle === "monthly" ? p.monthly : p.yearly;
            return (
              <div
                key={id}
                className={`relative flex flex-col rounded-2xl border p-6 ${id === "pro" ? "border-primary bg-card shadow-lg shadow-primary/10" : "border-border bg-card"}`}
              >
                {id === "pro" && (
                  <span className="absolute -top-3 left-6 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
                    Mais popular
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold">{p.name}</h2>
                  {current && <span className="rounded-md bg-secondary px-2 py-0.5 text-[11px]">Seu plano</span>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{p.tagline}</p>

                <div className="mt-5">
                  <span className="text-3xl font-bold">{price === 0 ? "Grátis" : formatBRL(price)}</span>
                  {price > 0 && <span className="text-sm text-muted-foreground">/{cycle === "monthly" ? "mês" : "ano"}</span>}
                </div>

                <ul className="mt-6 space-y-2.5 text-sm">
                  {(Object.keys(FEATURE_LABEL) as Array<keyof typeof FEATURE_LABEL>).map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>
                        {FEATURE_LABEL[f]}:{" "}
                        <strong>{p.limits[f] === null ? "ilimitado" : `${p.limits[f]}/mês`}</strong>
                      </span>
                    </li>
                  ))}
                  <li className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    <span>
                      Upload .zip até <strong>{p.upload.maxMb} MB</strong> ({p.upload.maxFiles} arquivos)
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    {p.github ? (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                    ) : (
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className={p.github ? "" : "text-muted-foreground"}>
                      Publicar direto no GitHub
                      <span className="block text-xs text-muted-foreground">
                        requer sua própria conta GitHub (gratuita) — não faz parte da assinatura
                      </span>
                    </span>
                  </li>
                </ul>

                <p className="mt-4 rounded-lg border border-border bg-secondary/30 p-3 text-xs leading-6 text-muted-foreground">
                  Tudo o que está listado acima já está incluso no valor do plano. Não há cobrança extra por uso de IA,
                  nem recursos adicionais vendidos à parte.
                </p>

                <div className="mt-auto pt-6">
                  {id === "free" ? (
                    <Link
                      to="/auth"
                      className="block rounded-lg border border-border px-4 py-2.5 text-center text-sm font-semibold"
                    >
                      Começar grátis
                    </Link>
                  ) : (
                    <button
                      onClick={() => subscribe.mutate(id as "pro" | "premium")}
                      disabled={subscribe.isPending || current}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                    >
                      {subscribe.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Crown className="h-4 w-4" />}
                      {current ? "Plano atual" : `Assinar ${p.name}`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-16">
          <PlanComparison />
        </div>

        <p className="mt-10 text-center text-xs text-muted-foreground">
          Ao assinar você concorda com os <Link to="/termos" className="underline">Termos de Uso</Link> e a{" "}
          <Link to="/privacidade" className="underline">Política de Privacidade</Link>.
        </p>
      </main>
    </div>
  );
}

export type { PlanId };
