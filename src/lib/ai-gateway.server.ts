// Server-only helper for calling Lovable AI Gateway.
const GATEWAY_URL = "https://ai.gateway.lovable.dev/v1/chat/completions";
// Fast, low-latency default so the whole app responds in a couple of seconds.
const DEFAULT_MODEL = "google/gemini-3.1-flash-lite";

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function callAI(
  messages: AiMessage[],
  opts?: { model?: string; json?: boolean; maxTokens?: number },
) {
  // Cache global: pedidos idênticos (de qualquer usuário) reaproveitam a resposta sem gastar IA.
  const payload = JSON.stringify({ m: opts?.model ?? DEFAULT_MODEL, messages, j: !!opts?.json });
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
  const hash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  let admin: typeof import("@/integrations/supabase/client.server").supabaseAdmin | null = null;
  try {
    admin = (await import("@/integrations/supabase/client.server")).supabaseAdmin;
    const { data } = await admin.from("ai_cache").select("response").eq("hash", hash).maybeSingle();
    if (data?.response) return data.response;
  } catch { /* cache indisponível: segue */ }
  const fresh = await callAIUncached(messages, opts);
  if (admin && fresh) await admin.from("ai_cache").upsert({ hash, response: fresh }).then(() => {}, () => {});
  return fresh;
}

// Teto global de chamadas SEM cache por janela (proteção de custo/abuso neste
// endereço público sem login). É por instância do servidor — em serverless
// cada instância tem o seu contador; ainda assim corta rajadas e abuso óbvio.
// Chamadas com hit no ai_cache nem passam por aqui (não custam IA).
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_UNCACHED_PER_WINDOW = 30;
const uncachedCallTimestamps: number[] = [];

function enforceRateLimit() {
  const now = Date.now();
  while (uncachedCallTimestamps.length && now - uncachedCallTimestamps[0] > RATE_WINDOW_MS) {
    uncachedCallTimestamps.shift();
  }
  if (uncachedCallTimestamps.length >= RATE_MAX_UNCACHED_PER_WINDOW) {
    throw new Error(
      "Muitas requisições em pouco tempo. Aguarde alguns segundos e tente novamente (respostas repetidas usam cache e não contam).",
    );
  }
  uncachedCallTimestamps.push(now);
}

async function callAIUncached(
  messages: AiMessage[],
  opts?: { model?: string; json?: boolean; maxTokens?: number },
) {
  enforceRateLimit();
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("LOVABLE_API_KEY não configurado");

  const body: Record<string, unknown> = {
    model: opts?.model ?? DEFAULT_MODEL,
    messages,
    temperature: 0.3,
  };
  if (opts?.maxTokens) body.max_tokens = opts.maxTokens;
  if (opts?.json) body.response_format = { type: "json_object" };

  const res = await fetch(GATEWAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });


  if (!res.ok) {
    const text = await res.text();
    if (res.status === 429) throw new Error("Limite de uso da IA atingido. Tente novamente em instantes.");
    if (res.status === 402) throw new Error("Créditos de IA esgotados. Adicione créditos ao workspace.");
    throw new Error(`Falha na IA (${res.status}): ${text.slice(0, 300)}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  return String(content);
}

export async function callAIJson<T = unknown>(
  messages: AiMessage[],
  opts?: { model?: string; maxTokens?: number },
): Promise<T> {
  const raw = await callAI(messages, { ...opts, json: true });

  // Strip code fences if any
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Try extracting first {...}
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]) as T;
    throw new Error("Resposta da IA não pôde ser interpretada como JSON.");
  }
}
