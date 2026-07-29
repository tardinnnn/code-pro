import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";

export const Route = createFileRoute("/termos")({
  component: Termos,
  head: () => ({
    meta: [
      { title: "Termos de Uso · Arsenal Tech" },
      { name: "description", content: "Termos de Uso da plataforma Arsenal Tech: assinaturas, limites de uso e responsabilidades." },
      { property: "og:title", content: "Termos de Uso · Arsenal Tech" },
      { property: "og:description", content: "Regras de uso, planos e cancelamento do Arsenal Tech." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Termos() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <article className="mx-auto max-w-3xl space-y-6 px-6 py-14">
        <h1 className="text-3xl font-bold">Termos de Uso</h1>
        <p className="text-sm text-muted-foreground">Última atualização: 28 de julho de 2026</p>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-xl font-semibold text-foreground">1. Sobre o serviço</h2>
          <p>
            O Arsenal Tech é uma plataforma de estudo e análise de código com apoio de inteligência artificial. O conteúdo
            gerado tem finalidade educacional e pode conter imprecisões; a revisão final é sempre responsabilidade do usuário.
          </p>

          <h2 className="text-xl font-semibold text-foreground">2. Conta</h2>
          <p>
            Você é responsável por manter a confidencialidade das suas credenciais e por toda atividade realizada na sua conta.
            Tokens de terceiros (como o GitHub) são armazenados exclusivamente para executar as ações que você solicita.
          </p>

          <h2 className="text-xl font-semibold text-foreground">3. Planos, teste gratuito e cobrança</h2>
          <p>
            Novos cadastros recebem 7 dias de acesso ao plano Pro sem necessidade de cartão. Ao fim do período, a conta passa
            automaticamente para o plano Free, com limites mensais reduzidos. Assinaturas pagas são cobradas de forma recorrente
            (mensal ou anual) até o cancelamento.
          </p>

          <h2 className="text-xl font-semibold text-foreground">4. Limites de uso</h2>
          <p>
            Cada plano possui limites mensais de análises, geração de questões e pesquisas. Ao atingir o limite, o recurso fica
            indisponível até a renovação do período ou até a mudança de plano.
          </p>

          <h2 className="text-xl font-semibold text-foreground">5. Cancelamento e reembolso</h2>
          <p>
            O cancelamento pode ser feito a qualquer momento e o acesso permanece até o fim do período já pago. Solicitações de
            reembolso seguem a legislação brasileira aplicável, incluindo o direito de arrependimento em até 7 dias da contratação.
          </p>

          <h2 className="text-xl font-semibold text-foreground">6. Uso aceitável</h2>
          <p>
            É proibido usar a plataforma para atividades ilegais, envio de conteúdo malicioso, tentativas de burlar limites de
            uso ou revenda não autorizada do serviço.
          </p>

          <h2 className="text-xl font-semibold text-foreground">7. Conteúdo do dicionário</h2>
          <p>
            Erros, conceitos e temas gerados a partir das suas análises podem ser publicados no dicionário global, sem incluir
            seu código-fonte completo nem dados pessoais.
          </p>

          <h2 className="text-xl font-semibold text-foreground">8. Contato</h2>
          <p>Dúvidas sobre estes termos podem ser enviadas pelo canal de suporte informado na plataforma.</p>
        </section>
      </article>
    </div>
  );
}
