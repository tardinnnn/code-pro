import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMySubscription, type SubscriptionSnapshot } from "@/lib/billing.functions";
import { PLANS } from "@/lib/plans";

export function useSubscription() {
  const fetcher = useServerFn(getMySubscription);
  const query = useQuery<SubscriptionSnapshot>({
    queryKey: ["subscription"],
    queryFn: () => fetcher({}),
    staleTime: 30_000,
  });
  const plan = query.data?.plan ?? "premium";
  return { ...query, plan, planDef: PLANS[plan] };
}

export function isQuotaError(e: unknown) {
  return e instanceof Error && e.message.includes("LIMITE_ATINGIDO");
}
