import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";
import { SITE_CONTACT_EMAIL, SITE_CONTACT_MAILTO } from "@/lib/site-contact";

export const Route = createFileRoute("/termos")({
  component: Termos,
  head: () => ({
    meta: [
      { title: "Termos de Uso · Arsenal Tech" },
      { name: "description", content: "Termos de Uso da plataforma Arsenal Tech: acesso, limites de uso e responsabilidades." },
      { property: "og:title", content: "Termos de Uso · Arsenal Tech" },
      { property: "og:description", content: "Regras de uso e limites do Arsenal Tech." },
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
        <p className="text-sm text-muted-foreground">Última atualização: 8 de dezembro de 2026</p>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-xl font-semibold text-foreground">1. Sobre o serviço</h2>
          <p>
            O Arsenal Tech é uma plataforma de estudo e análise de código com apoio de inteligência artificial. O conteúdo
            gerado tem finalidade educacional e pode conter imprecisões; a revisão final é sempre responsabilidade do usuário.
          </p>

          <h2 className="text-xl font-semibold text-foreground">2. Acesso e sessão pessoal</h2>
          <p>
            Neste endereço não há contas individuais de visitante: o serviço opera em modo pessoal, com sessão
            automática do próprio serviço. Tokens de terceiros (como o GitHub) são armazenados cifrados no servidor
            exclusivamente para executar as ações que você solicita, e podem ser apagados a qualquer momento em
            “Desconectar e apagar token”.
          </p>

          <h2 className="text-xl font-semibold text-foreground">3. Planos e cobrança</h2>
          <p>
            O catálogo de planos (Free, Pro e Premium) está descrito em “Planos e limites” como referência dos limites
            do produto. Nesta implantação não há checkout, assinatura, teste gratuito nem cobrança de nenhum valor.
          </p>

          <h2 className="text-xl font-semibold text-foreground">4. Limites de uso</h2>
          <p>
            Nesta implantação pessoal, os limites de envio exibidos no produto são os do plano Premium. Nossos
            provedores de IA podem recusar ou limitar requisições por capacidade; nesse caso, tente novamente em
            instantes.
          </p>

          <h2 className="text-xl font-semibold text-foreground">5. Desconexão e remoção de registros</h2>
          <p>
            Como não há assinatura, não há cancelamento nem reembolso aplicável neste endereço. Você pode desconectar
            o GitHub a qualquer momento para apagar a credencial salva; pedidos de remoção de outros registros devem
            ser feitos ao responsável pelo serviço pelo contato abaixo.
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
          <p>
            Dúvidas sobre estes termos podem ser enviadas ao responsável pelo serviço em{" "}
            <a href={SITE_CONTACT_MAILTO} className="text-primary underline underline-offset-2 decoration-primary/60">
              {SITE_CONTACT_EMAIL}
            </a>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
