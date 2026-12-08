// Server-only: monta o /sitemap.xml (rotas públicas + verbetes do dicionário).
// Fica fora do sistema de file-routes porque "sitemap.xml.ts" viraria a rota
// /sitemap/xml (o ponto separa segmentos no TanStack Router); quem chama é
// src/server.ts, que intercepta o path antes do handler do framework.

const STATIC_PATHS = [
  "/",
  "/dicionario",
  "/questoes",
  "/git-doctor",
  "/exemplos",
  "/exemplos-por-stack",
  "/exemplo-projeto",
  "/compatibilidade",
  "/metodologia",
  "/planos",
  "/privacidade",
  "/privacidade-do-codigo",
  "/termos",
] as const;

function xmlEscape(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export async function buildSitemapResponse(request: Request): Promise<Response> {
  const origin = new URL(request.url).origin;
  const today = new Date().toISOString().slice(0, 10);

  let slugs: string[] = [];
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("dictionary_entries")
      .select("slug")
      .order("slug", { ascending: true })
      .limit(5000);
    slugs = (data ?? []).map((row) => row.slug).filter(Boolean);
  } catch {
    // Sem banco acessível: serve só as rotas estáticas.
  }

  const urls = [
    ...STATIC_PATHS.map((path) => `${origin}${path}`),
    ...slugs.map((slug) => `${origin}/dicionario/${encodeURIComponent(slug)}`),
  ];

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((loc) => `  <url><loc>${xmlEscape(loc)}</loc><lastmod>${today}</lastmod></url>`),
    "</urlset>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=3600",
    },
  });
}
