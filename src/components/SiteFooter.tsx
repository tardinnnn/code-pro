import { Link } from "@tanstack/react-router";
import { Zap, Mail } from "lucide-react";
import { SITE_CONTACT_EMAIL, SITE_CONTACT_MAILTO } from "@/lib/site-contact";

const GROUPS: Array<{ label: string; links: Array<{ to: string; label: string }> }> = [
  {
    label: "Principal",
    links: [
      { to: "/", label: "Início" },
      { to: "/analisar", label: "Analisar código" },
      { to: "/github", label: "GitHub" },
    ],
  },
  {
    label: "Estudo",
    links: [
      { to: "/aprender", label: "Aprender" },
      { to: "/questoes", label: "Biblioteca de questões" },
      { to: "/pesquisar", label: "Pesquisar" },
      { to: "/dicionario", label: "Dicionário" },
      { to: "/git-doctor", label: "Git Doctor" },
    ],
  },
  {
    label: "Referência",
    links: [
      { to: "/exemplos", label: "Exemplos" },
      { to: "/exemplos-por-stack", label: "Exemplos por stack" },
      { to: "/exemplo-projeto", label: "Exemplo de projeto" },
      { to: "/compatibilidade", label: "Compatibilidade" },
      { to: "/metodologia", label: "Metodologia" },
      { to: "/planos", label: "Planos e limites" },
    ],
  },
  {
    label: "Legal",
    links: [
      { to: "/privacidade", label: "Política de Privacidade" },
      { to: "/privacidade-do-codigo", label: "Privacidade do código" },
      { to: "/termos", label: "Termos de Uso" },
    ],
  },
];

/** Footer global do site — montado uma vez no __root, visível em todas as rotas. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="relative z-10 border-t border-border bg-background/80 backdrop-blur">
      <div className="mx-auto max-w-6xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(4,1fr)]">
          <div className="space-y-3">
            <Link to="/" className="flex items-center gap-2" aria-label="arsenal.tech — página inicial">
              <span className="grid h-9 w-9 place-items-center rounded-lg bg-primary/15 text-primary">
                <Zap className="h-5 w-5" />
              </span>
              <span className="font-mono text-lg font-semibold">
                arsenal<span className="text-primary">.tech</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-muted-foreground">
              Seu laboratório pessoal de código: analise, estude, pesquise e publique no GitHub em um só lugar.
            </p>
            <a
              href={SITE_CONTACT_MAILTO}
              className="inline-flex items-center gap-2 text-sm text-primary underline underline-offset-2 decoration-primary/60"
            >
              <Mail className="h-4 w-4" /> {SITE_CONTACT_EMAIL}
            </a>
          </div>

          {GROUPS.map((g) => (
            <nav key={g.label} aria-label={g.label}>
              <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {g.label}
              </h2>
              <ul className="space-y-2">
                {g.links.map((l) => (
                  <li key={l.to + l.label}>
                    <Link to={l.to} className="text-sm text-muted-foreground transition hover:text-foreground">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground">
          <p>© {year} Arsenal Tech. Uso pessoal, sem contas individuais neste endereço.</p>
          <p>
            Dúvidas sobre privacidade ou estes termos:{" "}
            <a href={SITE_CONTACT_MAILTO} className="text-primary underline underline-offset-2 decoration-primary/60">
              {SITE_CONTACT_EMAIL}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
