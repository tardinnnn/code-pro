import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, FileWarning, KeyRound } from "lucide-react";
import { PublicHeader } from "@/components/PublicHeader";
import CodePrivacyPanel from "@/components/CodePrivacyPanel";

export const Route = createFileRoute("/privacidade-do-codigo")({
  ssr: false,
  component: PrivacidadeDoCodigo,
  head: () => ({
    meta: [
      { title: "Privacidade do código enviado · Arsenal Tech" },
      {
        name: "description",
        content:
          "Política operacional de uploads: retenção, exclusão, uso para treinamento, subprocessadores, região de processamento e proteção de código e segredos no Raio-X.",
      },
      { property: "og:title", content: "Privacidade do código enviado · Arsenal Tech" },
      {
        property: "og:description",
        content: "Saiba exatamente o que acontece com o seu .zip antes de enviar um projeto proprietário.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const SAFEGUARDS = [
  {
    icon: KeyRound,
    title: "Proteção de segredos",
    items: [
      "Arquivos .env, .env.* e afins são descartados na extração do .zip: o conteúdo não é lido nem enviado ao modelo.",
      "Pastas node_modules, .git, dist, build, coverage e binários também ficam fora — reduzindo o volume de dados expostos.",
      "Chaves que aparecem dentro do código-fonte são apontadas no relatório para você revogar; o valor completo não é reproduzido no histórico público nem em verbetes.",
      "Nenhum token do GitHub trafega pelo navegador: ele é guardado cifrado com AES-256-GCM no servidor e pode ser revogado a qualquer momento.",
    ],
  },
  {
    icon: FileWarning,
    title: "O que recomendamos antes de enviar código proprietário",
    items: [
      "Rode a análise primeiro em um módulo isolado para avaliar a saída antes de enviar o projeto inteiro.",
      "Remova credenciais reais e dumps de dados de clientes do .zip — a análise não precisa deles.",
      "Se o seu contrato exige processamento em região específica ou acordo de confidencialidade, fale com o suporte antes de qualquer upload.",
    ],
  },
] as const;

function PrivacidadeDoCodigo() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto max-w-4xl space-y-8 px-4 py-10">
        <header className="space-y-3">
          <h1 className="text-3xl font-bold tracking-tight">Privacidade do código enviado</h1>
          <p className="text-muted-foreground">
            Esta é a política operacional que vale para todo snippet ou .zip enviado ao Raio-X. Ela também aparece
            imediatamente acima do campo de upload dentro da plataforma, para que você decida{" "}
            <strong className="text-foreground">antes</strong> de enviar um protótipo real.
          </p>
        </header>

        <CodePrivacyPanel />

        {SAFEGUARDS.map((s) => (
          <section key={s.title} className="rounded-xl border border-border bg-card p-5">
            <div className="mb-3 flex items-center gap-2">
              <s.icon className="h-4 w-4 text-primary" />
              <h2 className="font-semibold">{s.title}</h2>
            </div>
            <ul className="space-y-2 text-sm leading-7 text-muted-foreground">
              {s.items.map((i) => (
                <li key={i}>• {i}</li>
              ))}
            </ul>
          </section>
        ))}

        <div className="flex flex-wrap gap-3">
          <Link
            to="/privacidade"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Política de Privacidade completa <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/metodologia"
            className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-secondary"
          >
            Metodologia da análise
          </Link>
        </div>
      </main>
    </div>
  );
}
