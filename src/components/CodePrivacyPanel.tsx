import { Link } from "@tanstack/react-router";
import { Shield, Clock, Brain, Server, Globe, Trash2, Lock } from "lucide-react";

const ROWS = [
  {
    icon: Clock,
    label: "Retenção",
    value: "Código bruto: apagado após a análise",
    detail:
      "O conteúdo dos arquivos (.zip ou snippet) é mantido apenas em memória durante o processamento da requisição e não é gravado em banco nem em storage. Só o resultado da análise (diagnósticos, explicações e sugestões em texto) pode ficar registrado na implantação pessoal do serviço, para gerar verbetes e questões públicos.",
  },
  {
    icon: Brain,
    label: "Treinamento de IA",
    value: "Não usamos seu código para treinar modelos",
    detail:
      "As requisições seguem para o Lovable AI Gateway apenas para gerar a resposta daquela análise. Nós não treinamos, afinamos nem alimentamos conjuntos de dados com o seu código, e não autorizamos esse uso pelos provedores.",
  },
  {
    icon: Server,
    label: "Subprocessadores",
    value: "Lovable (Cloud e AI Gateway) e Google (Gemini)",
    detail:
      "Lovable Cloud hospeda a aplicação, o banco de dados e a autenticação. O Lovable AI Gateway intermedia as chamadas ao modelo de linguagem Google Gemini, que processa o texto do código para gerar a resposta. Nenhum outro terceiro recebe o conteúdo enviado para análise.",
  },
  {
    icon: Globe,
    label: "Região de processamento",
    value: "Infraestrutura em nuvem gerenciada, fora do Brasil",
    detail:
      "O processamento ocorre em datacenters dos provedores acima, o que pode envolver transferência internacional de dados nos termos da LGPD. Se o seu projeto exige processamento restrito a uma região específica, não envie o código neste endereço.",
  },
  {
    icon: Trash2,
    label: "Exclusão",
    value: "Pelo responsável do serviço",
    detail:
      "Não há contas individuais nem tela de exclusão neste endereço (uso pessoal, sem login). Para remover registros, solicite ao responsável pelo serviço; a credencial do GitHub você apaga você mesmo em “Desconectar e apagar token”. Verbetes gerados para o dicionário global permanecem públicos, mas descrevem apenas o conceito ou erro — nunca o seu código.",
  },
  {
    icon: Lock,
    label: "Isolamento entre visitantes",
    value: "Não há contas individuais neste endereço",
    detail:
      "A sessão é a do próprio serviço (implantação pessoal), sem isolamento por visitante. Por isso, não envie segredos reais nem dados de clientes. O tráfego é criptografado em trânsito (HTTPS).",
  },
] as const;

export default function CodePrivacyPanel() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex items-center gap-2 border-b border-border bg-secondary/30 px-5 py-4">
        <Shield className="h-4 w-4 text-primary" />
        <div>
          <h3 className="font-semibold">Antes de enviar: o que acontece com o seu código</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Ficha de retenção, treinamento, subprocessadores, região, exclusão e isolamento.
          </p>
        </div>
      </header>

      <ul className="divide-y divide-border/60">
        {ROWS.map((r) => (
          <li key={r.label} className="grid gap-1 px-5 py-4 md:grid-cols-[220px_1fr] md:gap-6">
            <div className="flex items-start gap-2">
              <r.icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div>
                <p className="text-sm font-semibold text-foreground">{r.label}</p>
                <p className="text-xs text-primary">{r.value}</p>
              </div>
            </div>
            <p className="text-sm leading-7 text-muted-foreground">{r.detail}</p>
          </li>
        ))}
      </ul>

      <footer className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
        Arquivos <code className="rounded bg-secondary px-1">.env</code>, chaves e pastas como{" "}
        <code className="rounded bg-secondary px-1">node_modules</code>,{" "}
        <code className="rounded bg-secondary px-1">.git</code>,{" "}
        <code className="rounded bg-secondary px-1">dist</code> e{" "}
        <code className="rounded bg-secondary px-1">build</code> são ignorados automaticamente no .zip. Detalhes completos na{" "}
        <Link to="/privacidade" className="text-primary underline">
          Política de Privacidade
        </Link>
        .
      </footer>
    </div>
  );
}
