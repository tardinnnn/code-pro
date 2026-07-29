// Server-only: checkout do provedor de pagamento (Paddle).
// Enquanto o Paddle não estiver ativado no projeto, devolve uma mensagem amigável
// em vez de quebrar a página de planos.
import type { CheckoutResult } from "./billing.functions";

export async function createPaddleCheckout(
  plan: "pro" | "premium",
  cycle: "monthly" | "yearly",
): Promise<CheckoutResult> {
  const priceId = process.env[`PADDLE_PRICE_${plan.toUpperCase()}_${cycle.toUpperCase()}`];
  if (!priceId) {
    return {
      url: null,
      message: "O checkout ainda está sendo configurado. Enquanto isso, aproveite o período de teste do plano Pro.",
    };
  }
  return { url: null, message: "Checkout indisponível no momento." };
}
