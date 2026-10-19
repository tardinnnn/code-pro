// Server-only: cotas de uso e plano vigente.
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Feature, PlanId } from "./plans";

export class QuotaError extends Error {
  plan: PlanId;
  feature: Feature;
  limit: number | null;
  used: number | null;
  constructor(feature: Feature, plan: PlanId, limit: number | null, used: number | null) {
    super(
      `LIMITE_ATINGIDO: você usou ${used ?? "?"} de ${limit ?? "?"} deste recurso no plano ${plan.toUpperCase()} neste mês. Faça upgrade em /planos para continuar.`,
    );
    this.name = "QuotaError";
    this.plan = plan;
    this.feature = feature;
    this.limit = limit;
    this.used = used;
  }
}

export async function consumeQuota(_userId: string, _feature: Feature) {
  // Uso pessoal: sem limites.
  return { allowed: true, plan: "premium" as PlanId, limit: null, used: null };
}

export async function getPlan(_userId: string): Promise<PlanId> {
  return "premium";
}

export async function getUsage(userId: string, feature: Feature): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc("feature_usage", { _user_id: userId, _feature: feature });
  if (error) return 0;
  return Number(data ?? 0);
}
