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

export async function consumeQuota(userId: string, feature: Feature) {
  const { data, error } = await supabaseAdmin.rpc("check_and_consume", {
    _user_id: userId,
    _feature: feature,
  });
  if (error) throw new Error(`Falha ao verificar seu plano: ${error.message}`);
  const res = data as unknown as { allowed: boolean; plan: PlanId; limit: number | null; used: number | null };
  if (!res?.allowed) throw new QuotaError(feature, res?.plan ?? "free", res?.limit ?? null, res?.used ?? null);
  return res;
}

export async function getPlan(userId: string): Promise<PlanId> {
  const { data, error } = await supabaseAdmin.rpc("current_plan", { _user_id: userId });
  if (error) return "free";
  return ((data as unknown as string) ?? "free") as PlanId;
}

export async function getUsage(userId: string, feature: Feature): Promise<number> {
  const { data, error } = await supabaseAdmin.rpc("feature_usage", { _user_id: userId, _feature: feature });
  if (error) return 0;
  return Number(data ?? 0);
}
