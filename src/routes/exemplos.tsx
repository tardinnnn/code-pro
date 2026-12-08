import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, FileCode2, FolderTree, Layers, ListChecks, ShieldCheck, Zap } from "lucide-react";
import { OutputShowcase } from "@/components/OutputShowcase";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/exemplos")({
  ssr: false,
  component: Exemplos,
  head: () => ({
    meta: [
      { title: "Exemplos reais de saída · Arsenal Tech" },
      {
        name: "description",
        content:
          "Veja entradas e saídas reais do Arsenal Tech: Raio-X de código, análise de segurança, pesquisa dirigida, questões com gabarito e Git Doctor — sem precisar criar conta.",
      },
      { property: "og:title", content: "Exemplos reais de saída · Arsenal Tech" },
      {
        property: "og:description",
        content: "Demonstração interativa com entrada e saída reais de cada recurso da plataforma.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const DOCS = [
  {
    to: "/dicionario",
    icon: BookOpen,
    title: "Dicionário público",
    desc: "Base coletiva de erros e conceitos, aberta para leitura sem conta. Cada entrada mostra o padrão de explicação que a plataforma produz.",
  },
  {
    to: "/questoes",
    icon: ListChecks,
    title: "Biblioteca de questões",
    desc: "Conjuntos de questões gerados por usuários, com gabarito comentado. Navegue livremente e avalie a profundidade do material.",
  },
  {
    to: "/metodologia",
    icon: ShieldCheck,
    title: "Metodologia da análise de segurança",
    desc: "Categorias verificadas com critérios, modelo de IA usado, o que está fora do escopo, tratamento de falsos positivos e casos auditáveis em Node, Python, React e PHP.",
  },
  {
    to: "/exemplos-por-stack",
    icon: Layers,
    title: "Casos reproduzíveis por stack",
    desc: "Node + Express, Django + DRF, Go, Spring Boot, Next.js full-stack e testes/CI-CD: arquivos de entrada completos, achados com arquivo, linha e severidade, e a saída integral da análise.",
  },
  {
    to: "/exemplo-projeto",
    icon: FolderTree,
    title: "Projeto completo analisado (monorepo)",
    desc: "Monorepo de exemplo processado ao vivo: relações entre arquivos, dependências obsoletas e não usadas, configurações, rotas, exclusões, profundidade e comportamento em monorepos.",
  },


  {
    to: "/privacidade",
    icon: FileCode2,
    title: "Privacidade do código",
    desc: "Como o código enviado é processado, qual provedor de IA é usado e o que não é armazenado.",
  },
];


function Exemplos() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="mx-auto max-w-6xl space-y-12 px-6 py-12">
        <section>
          <span className="inline-flex items-center gap-2 rounded-full border border-border bg-card/60 px-3 py-1 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Sem cadastro · veja antes de testar
          </span>
          <h1 className="mt-4 text-4xl font-bold sm:text-5xl">Veja o resultado antes de testar</h1>
          <p className="mt-4 max-w-3xl text-muted-foreground">
            Cada aba abaixo mostra uma <strong className="text-foreground">entrada real</strong> enviada à plataforma e a{" "}
            <strong className="text-foreground">saída completa</strong> devolvida em execução registrada, com a mesma
            tipografia e os mesmos blocos de código que você vê dentro do produto. Nada foi encurtado para parecer
            melhor — mas, como a análise é assistida por IA, rodar o mesmo código hoje pode gerar achados com
            severidades diferentes dos registrados aqui.
          </p>
        </section>

        <section>
          <OutputShowcase />
        </section>

        <section>
          <h2 className="text-2xl font-bold">Explore o conteúdo público</h2>
          <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
            Além da demonstração, todo o acervo gerado pelos usuários fica aberto. Use como amostra de qualidade: é o mesmo
            material que a plataforma produz no dia a dia.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {DOCS.map((d) => (
              <Link
                key={d.title}
                to={d.to}
                className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/50"
              >
                <d.icon className="h-5 w-5 text-primary" />
                <h3 className="mt-3 font-semibold group-hover:text-primary">{d.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{d.desc}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card/60 p-6">
          <h2 className="text-xl font-bold">O que esperar — e o que não esperar</h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-foreground">Entrega</h3>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                <li>• Explicações em português, com causa, correção e prevenção.</li>
                <li>• Blocos de código prontos para copiar, com destaque de sintaxe.</li>
                <li>• Resultado na tela e, quando público, verbetes e questões na biblioteca coletiva.</li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground">Limitações</h3>
              <ul className="mt-2 space-y-2 text-sm text-muted-foreground">
                <li>• A análise é assistida por IA: pode gerar falsos positivos.</li>
                <li>• O código não é executado — não há teste dinâmico nem pentest.</li>
                <li>• Não substitui auditoria profissional nem ferramentas SAST/DAST.</li>
                <li>
                  •{" "}
                  <Link to="/metodologia" className="text-primary underline">
                    Metodologia completa: critérios, escopo e falsos positivos
                  </Link>
                  .
                </li>

              </ul>
            </div>
          </div>
        </section>

        <section className="text-center">
          <Link
            to="/analisar"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90"
          >
            Testar com o meu código <ArrowRight className="h-4 w-4" />
          </Link>
          <p className="mt-3 text-xs text-muted-foreground">
            Sem cadastro · limites de envio em{" "}
            <Link to="/planos" className="text-primary underline">
              Planos e limites
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
