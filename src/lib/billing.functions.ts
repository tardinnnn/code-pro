import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Feature, PlanId } from "./plans";

export interface SubscriptionSnapshot {
  plan: PlanId;
  status: string;
  trial_ends_at: string | null;
  trial_days_left: number | null;
  current_period_end: string | null;
  billing_cycle: string | null;
  cancel_at_period_end: boolean;
  usage: Array<{ feature: Feature; used: number; limit: number | null }>;
  period_resets_at: string;
}

const FEATURES: Feature[] = ["analysis", "questions", "research", "git_doctor", "quiz"];

export const getMySubscription = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<SubscriptionSnapshot> => {
    const { getPlan, getUsage } = await import("./billing.server");
    const { PLANS } = await import("./plans");

    const { data: row } = await context.supabase
      .from("subscriptions")
      .select("plan, status, trial_ends_at, current_period_end, billing_cycle, cancel_at_period_end")
      .eq("user_id", context.userId)
      .maybeSingle();

    const plan = await getPlan(context.userId);
    const usage = await Promise.all(
      FEATURES.map(async (feature) => ({
        feature,
        used: await getUsage(context.userId, feature),
        limit: PLANS[plan].limits[feature],
      })),
    );

    const trialEnds = row?.trial_ends_at ?? null;
    const trialDaysLeft =
      row?.status === "trialing" && trialEnds
        ? Math.max(0, Math.ceil((new Date(trialEnds).getTime() - Date.now()) / 86_400_000))
        : null;

    const now = new Date();
    const resets = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    return {
      plan,
      status: row?.status ?? "free",
      trial_ends_at: trialEnds,
      trial_days_left: trialDaysLeft,
      current_period_end: row?.current_period_end ?? null,
      billing_cycle: row?.billing_cycle ?? null,
      cancel_at_period_end: row?.cancel_at_period_end ?? false,
      usage,
      period_resets_at: resets.toISOString(),
    };
  });

const CheckoutInput = z.object({
  plan: z.enum(["pro", "premium"]),
  cycle: z.enum(["monthly", "yearly"]),
});

export interface CheckoutResult {
  url: string | null;
  message?: string;
}

export const createCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => CheckoutInput.parse(i))
  .handler(async ({ data }): Promise<CheckoutResult> => {
    const { createPaddleCheckout } = await import("./paddle.server");
    return createPaddleCheckout(data.plan, data.cycle);
  });
