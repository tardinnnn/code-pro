import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/PublicHeader";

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
        <p className="text-sm text-muted-foreground">Última atualização: 28 de julho de 2026</p>

        <section className="space-y-3 text-sm leading-relaxed text-muted-foreground">
          <h2 className="text-xl font-semibold text-foreground">1. Dados que coletamos</h2>
          <p>
            Dados de cadastro (nome de exibição e e-mail), conteúdo que você envia (códigos, textos e temas de pesquisa),
            registros de uso das funcionalidades e, quando você conecta o GitHub, o token de acesso fornecido por você.
          </p>

          <h2 className="text-xl font-semibold text-foreground">2. Como usamos</h2>
          <p>
            Para autenticar seu acesso, gerar as análises e estudos solicitados, controlar limites do plano contratado, processar
            pagamentos e melhorar a plataforma.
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
            Você pode solicitar acesso, correção, portabilidade, anonimização ou exclusão dos seus dados, além da revogação de
            consentimento, pelo canal de suporte.
          </p>

          <h2 className="text-xl font-semibold text-foreground">6. Segurança e retenção</h2>
          <p>
            Os dados são armazenados com controle de acesso por usuário e criptografia em trânsito. Mantemos as informações
            enquanto sua conta estiver ativa ou pelo prazo exigido por lei.
          </p>

          <h2 className="text-xl font-semibold text-foreground">7. Privacidade do código</h2>
          <p>
            Quando você cola um trecho ou envia um projeto em .zip para análise, o código é transmitido de forma criptografada
            até nossos servidores e processado pelo Lovable AI Gateway (modelos de linguagem, como Google Gemini) exclusivamente
            para gerar o Raio-X solicitado. O código-fonte bruto não é armazenado permanentemente: salvamos apenas o resultado
            da análise (diagnósticos, explicações e sugestões) no histórico pessoal do usuário, protegido por regras de acesso
            que isolam cada conta.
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
            uma região específica, entre em contato antes de enviar o código.
          </p>

          <h2 className="text-xl font-semibold text-foreground">9. Retenção, exclusão e isolamento</h2>
          <p>
            O conteúdo dos arquivos enviados é mantido apenas em memória durante o processamento da requisição e não é gravado
            em banco de dados nem em storage. O resultado da análise é armazenado no histórico da sua conta enquanto ela
            existir. Você pode apagar itens do histórico ou excluir a conta a qualquer momento em <strong>Minha conta</strong>;
            a exclusão remove o histórico de análises e as credenciais do GitHub associadas. Cada registro é vinculado ao seu
            identificador de usuário e protegido por políticas de acesso a nível de linha, de forma que outras contas não
            conseguem ler ou listar suas análises. Todo o tráfego é criptografado em trânsito (HTTPS).
          </p>

          <h2 className="text-xl font-semibold text-foreground">10. Contato</h2>
          <p>Pedidos relacionados a dados pessoais podem ser feitos pelo canal de suporte informado na plataforma.</p>

        </section>
      </article>
    </div>
  );
}
