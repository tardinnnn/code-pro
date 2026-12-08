import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";
import CompatibilityMatrix from "@/components/CompatibilityMatrix";

export const Route = createFileRoute("/compatibilidade")({
  component: Compatibilidade,
  head: () => ({
    meta: [
      { title: "Matriz de compatibilidade · Arsenal Tech" },
      { name: "description", content: "Linguagens, versões, frameworks, gerenciadores de pacote, monorepos e profundidade de análise suportados pelo Raio-X do Arsenal Tech." },
      { property: "og:title", content: "Matriz de compatibilidade · Arsenal Tech" },
      { property: "og:description", content: "Confirme se seu projeto é compatível: versões, frameworks, gerenciadores e suporte a monorepos, stack por stack." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function Compatibilidade() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10">
        <div>
          <h1 className="text-3xl font-bold">Matriz de compatibilidade</h1>
          <p className="mt-2 max-w-3xl text-muted-foreground">
            Confirme se o seu projeto é compatível antes de enviar. Abaixo estão as linguagens e versões aceitas, os frameworks
            reconhecidos, os gerenciadores de pacote lidos e a profundidade real da análise em cada stack — incluindo o que
            está e o que não está incluído em monorepos.
          </p>
        </div>

        <CompatibilityMatrix />

        <p className="text-sm text-muted-foreground">
          Detalhes sobre critérios de segurança, falsos positivos e limitações estão na{" "}
          <Link to="/metodologia" className="text-primary underline underline-offset-2 decoration-primary/60">página de metodologia</Link>.
        </p>
      </main>
    </div>
  );
}
