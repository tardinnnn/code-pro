import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";
import { SITE_CONTACT_EMAIL, SITE_CONTACT_MAILTO } from "@/lib/site-contact";

export const Route = createFileRoute("/privacidade")({
  component: Privacidade,
  head: () => ({
    meta: [
      { title: "Política de Privacidade · Arsenal Tech" },
      { name: "description", content: "Como o Arsenal Tech coleta, usa e protege seus dados pessoais conforme a LGPD." },
      { property: "og:title", content: "Política de Privacidade · Arsenal Tech" },
      { property: "og:description", content: "Tratamento de dados, direitos do titular e segurança no Arsenal Tech." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function Privacidade() {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <article className="mx-auto max-w-3xl space-y-6 px-6 py-14">
        <h1 className="text-3xl font-bold">Política de Privacidade</h1>
        <p className="text-sm text-muted-foreground">Última atualização: 8 de dezembro de 2026</p>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-xl font-semibold text-foreground">1. Dados que coletamos</h2>
          <p>
            Neste endereço não há cadastro de visitantes (sem login, nome ou e-mail pessoal). Coletamos o conteúdo que
            você envia (códigos, textos e temas de pesquisa), registros de uso das funcionalidades, o resultado das
            análises geradas e — somente quando você conecta — o token de acesso do GitHub fornecido por você,
            guardado cifrado no servidor.
          </p>

          <h2 className="text-xl font-semibold text-foreground">2. Como usamos</h2>
          <p>
            Para gerar as análises e os estudos solicitados, alimentar o dicionário e a biblioteca públicos a partir
            dos resultados e melhorar a plataforma. Não há cobrança nem processamento de pagamentos neste endereço.
          </p>

          <h2 className="text-xl font-semibold text-foreground">3. Compartilhamento</h2>
          <p>
            Compartilhamos apenas o necessário com provedores de infraestrutura, de inteligência artificial e de pagamento. Não
            vendemos dados pessoais.
          </p>

          <h2 className="text-xl font-semibold text-foreground">4. Conteúdo público</h2>
          <p>
            Verbetes do dicionário global (erros, conceitos e temas) ficam visíveis para todos os usuários. Seu código enviado
            para análise não é publicado.
          </p>

          <h2 className="text-xl font-semibold text-foreground">5. Seus direitos (LGPD)</h2>
          <p>
            Como não há contas individuais neste endereço, pedidos de acesso, correção, anonimização ou exclusão de
            registros devem ser feitos ao responsável pelo serviço pelo e-mail{" "}
            <a href={SITE_CONTACT_MAILTO} className="text-primary underline underline-offset-2 decoration-primary/60">
              {SITE_CONTACT_EMAIL}
            </a>
            . Desconectar o GitHub na página de integração apaga a credencial salva imediatamente.
          </p>

          <h2 className="text-xl font-semibold text-foreground">6. Segurança e retenção</h2>
          <p>
            Os dados são armazenados com criptografia em trânsito (HTTPS) e acesso restrito ao servidor. Mantemos os
            resultados das análises enquanto o serviço estiver ativo ou pelo prazo exigido por lei. Como a sessão é a
            do próprio serviço (uso pessoal, sem login por visitante), não envie segredos reais nem dados de clientes.
          </p>

          <h2 className="text-xl font-semibold text-foreground">7. Privacidade do código</h2>
          <p>
            Quando você cola um trecho ou envia um projeto em .zip para análise, o código é transmitido de forma criptografada
            até nossos servidores e processado pelo Lovable AI Gateway (modelos de linguagem, como Google Gemini) exclusivamente
            para gerar o Raio-X solicitado. O código-fonte bruto não é armazenado permanentemente: apenas o resultado
            da análise (diagnósticos, explicações e sugestões) pode ficar registrado na conta pessoal do serviço para
            gerar os verbetes e questões públicos. Não há isolamento por visitante neste endereço.
          </p>
          <p>
            Os códigos enviados não são usados para treinar ou afinar modelos de IA. Erros e conceitos detectados pela IA
            podem ser adicionados ao dicionário global como verbetes públicos, mas isso acontece sem expor o código original
            ou dados de identificação. Arquivos de configuração sensíveis, como <code>.env</code>, além de pastas como{" "}
            <code>node_modules</code>, <code>.git</code>, <code>dist</code> e <code>build</code>, são ignorados automaticamente
            no processamento de .zip.
          </p>

          <h2 className="text-xl font-semibold text-foreground">8. Subprocessadores e região de processamento</h2>
          <p>
            Utilizamos os seguintes subprocessadores: <strong>Lovable Cloud</strong> (hospedagem da aplicação, banco de dados e
            autenticação), <strong>Lovable AI Gateway</strong> (intermediação das chamadas de IA) e <strong>Google</strong>
            {" "}(modelos Gemini que processam o texto enviado para gerar a análise). Nenhum outro terceiro recebe o conteúdo do
            código enviado. O processamento ocorre em datacenters em nuvem desses provedores, fora do Brasil, o que pode
            envolver transferência internacional de dados nos termos da LGPD. Se o seu projeto exige processamento restrito a
            uma região específica, não envie o código neste endereço.
          </p>

          <h2 className="text-xl font-semibold text-foreground">9. Retenção, exclusão e isolamento</h2>
          <p>
            O conteúdo dos arquivos enviados é mantido apenas em memória durante o processamento da requisição e não é gravado
            em banco de dados nem em storage. O resultado da análise pode ser armazenado no histórico da implantação
            pessoal enquanto o serviço estiver ativo. Não há contas individuais de visitante nem tela de exclusão
            neste endereço: registros e a credencial do GitHub podem ser removidos pelo responsável do serviço mediante
            solicitação ao contato abaixo — e, no caso do GitHub, você mesmo pode apagar a credencial a qualquer
            momento em “Desconectar e apagar token”. Verbetes já publicados no dicionário global descrevem apenas o
            conceito ou erro, nunca o código enviado. Todo o tráfego é criptografado em trânsito (HTTPS).
          </p>

          <h2 className="text-xl font-semibold text-foreground">10. Contato</h2>
          <p>
            Pedidos relacionados a dados pessoais podem ser feitos ao responsável pelo serviço em{" "}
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
