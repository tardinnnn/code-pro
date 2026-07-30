import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Github, ShieldCheck, BookOpen, Search, Zap, FileCode2 } from "lucide-react";
import { useSession } from "@/hooks/use-session";
import { PlanComparison } from "@/components/PlanComparison";
import { OutputShowcase } from "@/components/OutputShowcase";
import { PLANS } from "@/lib/plans";



export const Route = createFileRoute("/")({
  component: Landing,
  head: () => ({
    meta: [
      { title: "Arsenal Tech — Do vibe coding ao domínio real" },
      { name: "description", content: "Analise, publique no GitHub e aprenda com o código que você gera com IA. Raio-X, dicionário global de erros e desafios práticos em português." },
      { property: "og:title", content: "Arsenal Tech" },
      { property: "og:description", content: "Plataforma de aceleração para quem cria com IA." },
    ],
  }),
});

function Landing() {
  const { isAuthenticated, loading } = useSession();
  return (
    <div className="min-h-screen relative overflow-hidden">

      <div className="absolute inset-0 grid-bg opacity-40 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
            <Zap className="h-5 w-5" />
          </div>
          <span className="font-mono text-lg font-semibold">arsenal<span className="text-primary">.tech</span></span>
        </Link>
        <nav className="flex items-center gap-3 text-sm">
          <Link to="/exemplos" className="text-muted-foreground hover:text-foreground">Exemplos</Link>
          <Link to="/dicionario" className="text-muted-foreground hover:text-foreground">Dicionário</Link>
          <Link to="/questoes" className="text-muted-foreground hover:text-foreground">Questões</Link>


          {loading ? (
            <span className="h-9 w-40 rounded-md bg-secondary/50 animate-pulse" aria-hidden />
          ) : isAuthenticated ? (
            <Link to="/hub" className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground hover:opacity-90">
              Ir para o painel
            </Link>
          ) : (
            <>
              <Link to="/auth" className="rounded-md border border-border px-4 py-2 font-medium hover:bg-secondary">Entrar</Link>
              <Link to="/auth" className="rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground hover:opacity-90">
                Começar grátis
              </Link>
            </>
          )}
        </nav>

      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pt-16 pb-24 text-center">
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-4 py-1.5 text-xs text-muted-foreground backdrop-blur">
          <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
          Para quem cria com Lovable, Base44, v0, Bolt e quer sair do "copia e cola"
        </div>
        <h1 className="mt-6 text-5xl font-bold leading-tight sm:text-7xl">
          Do código gerado por IA<br />
          <span className="text-gradient">ao GitHub que você domina.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
          Uma plataforma de aceleração e transição de carreira: o código gerado por IA vira sua principal ferramenta de estudo, com Raio-X, análise de segurança, publicação direta no GitHub, desafios práticos e um dicionário global de erros e conceitos.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          {isAuthenticated ? (
            <Link to="/hub" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90">
              Continuar de onde parei <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link to="/auth" className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90">
              Começar grátis (7 dias de Pro) <ArrowRight className="h-4 w-4" />
            </Link>
          )}

          <Link to="/planos" className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary">
            Ver planos
          </Link>
          <Link to="/dicionario" className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary">
            Explorar Dicionário
          </Link>
          <Link to="/exemplos" className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary">
            Ver exemplos reais
          </Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Free <strong className="text-foreground">R$ {PLANS.free.monthly}</strong> para sempre · Pro <strong className="text-foreground">R$ {PLANS.pro.monthly}/mês</strong> (ou R$ {PLANS.pro.yearly}/ano) · Premium <strong className="text-foreground">R$ {PLANS.premium.monthly}/mês</strong> (ou R$ {PLANS.premium.yearly}/ano)
        </p>
        <p className="mt-1 text-xs text-muted-foreground">Valores em BRL com impostos inclusos. Sem cartão no teste, cancelamento a qualquer momento.</p>
      </section>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="mb-6 text-center">
          <h2 className="text-3xl font-bold">Veja a saída real antes de criar conta</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-muted-foreground">
            Entrada de verdade, resposta de verdade — o mesmo formato, a mesma tipografia e os mesmos blocos de código que você recebe dentro da plataforma.
          </p>
        </div>
        <OutputShowcase compact />
        <div className="mt-6 flex justify-center">
          <Link to="/exemplos" className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary">
            Ver todos os exemplos e a documentação <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>


      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[
            { to: "/analisar", icon: FileCode2, title: "Raio-X do código", desc: "TypeScript, Python, Go, Java, React, Next.js, Vue, monorepos e mais. Cole snippet ou envie .zip. A IA detecta a stack, explica linha por linha e mapeia segurança e bugs." },
            { to: "/analisar", icon: ShieldCheck, title: "Segurança + bugs", desc: "Chaves vazadas, CORS, loops, imports mortos. Refactor lado a lado: atual vs otimizado." },
            { to: "/github", icon: Github, title: "GitHub em 1 clique", desc: "Repo novo ou existente, público ou privado, branch alvo, commits seguidos, diff preview e Pull Request — com README, .gitignore e licença via IA." },
            { to: "/aprender", icon: BookOpen, title: "Central de aprendizado", desc: "Quizzes de fixação, cenários reais e desafios com editor tipo VS Code embutido." },
            { to: "/pesquisar", icon: Search, title: "Pesquisa dirigida", desc: "Digite um tema, receba um estudo concreto e ele vai automaticamente para a biblioteca compartilhada." },
            { to: "/dicionario", icon: Zap, title: "Dicionário global", desc: "Cada erro, conceito ou tema vira patrimônio do Arsenal Tech: um verdadeiro dicionário coletivo." },
          ].map((f) => (
            <Link key={f.title} to={f.to} className="group block rounded-xl border border-border bg-card p-6 text-left transition hover:border-primary/50">
              <f.icon className="h-6 w-6 text-primary" />
              <h3 className="mt-4 font-semibold group-hover:text-primary">{f.title}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.desc}</p>
            </Link>
          ))}
        </div>
        <p className="mt-6 rounded-xl border border-border bg-card px-5 py-4 text-sm text-muted-foreground">
          <strong className="text-foreground">Vai enviar código proprietário?</strong> O código bruto não é armazenado
          nem usado para treinar modelos, arquivos <span className="font-mono">.env</span> e segredos são descartados no
          upload, e você pode excluir o histórico quando quiser.{" "}
          <Link to="/privacidade-do-codigo" className="font-medium text-primary underline">
            Ler a política de uploads
          </Link>
          .
        </p>
      </section>



      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        <PlanComparison />
        <div className="mt-8 flex justify-center">
          <Link to="/planos" className="inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 font-semibold hover:bg-secondary">
            Ver planos e assinar <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="relative z-10 border-t border-border py-8 text-center text-xs text-muted-foreground">
        <div className="mb-3 flex justify-center gap-4">
          <Link to="/exemplos" className="hover:text-foreground">Exemplos reais</Link>
          <Link to="/dicionario" className="hover:text-foreground">Dicionário</Link>
          <Link to="/planos" className="hover:text-foreground">Planos</Link>

          <Link to="/termos" className="hover:text-foreground">Termos de Uso</Link>
          <Link to="/privacidade" className="hover:text-foreground">Política de Privacidade</Link>
        </div>
        Arsenal Tech · construído para desenvolvedores AI-first
      </footer>

    </div>
  );
}
