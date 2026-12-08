import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";
import { ArrowLeft } from "lucide-react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import { SiteFooter } from "@/components/SiteFooter";

const NOT_FOUND_LINKS = [
  { to: "/analisar", label: "Analisar código" },
  { to: "/aprender", label: "Aprender" },
  { to: "/dicionario", label: "Dicionário" },
  { to: "/questoes", label: "Biblioteca de questões" },
  { to: "/exemplos", label: "Ver exemplos" },
] as const;

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <div className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="max-w-md text-center">
          <h1 className="font-mono text-7xl font-bold text-gradient">404</h1>
          <h2 className="mt-4 text-xl font-semibold">Página não encontrada</h2>
          <p className="mt-2 text-sm text-muted-foreground">Essa rota não existe no Arsenal Tech.</p>
          <nav aria-label="Links úteis" className="mt-6 flex flex-wrap justify-center gap-2">
            {NOT_FOUND_LINKS.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="rounded-md border border-border px-3 py-2 text-sm font-medium transition hover:border-primary/60 hover:text-primary"
              >
                {l.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4">
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Voltar ao início
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error: rawError, reset }: { error: unknown; reset: () => void }) {
  const error = rawError as Error;
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">Algo travou por aqui</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tente recarregar. Se persistir, avise.</p>
        <div className="mt-6 flex justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
          >
            Tentar de novo
          </button>
          <a href="/" className="rounded-md border border-border px-4 py-2 text-sm font-semibold">Início</a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Arsenal Tech — Seu laboratório pessoal de código" },
      { name: "description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { name: "author", content: "Arsenal Tech" },
      { property: "og:title", content: "Arsenal Tech — Seu laboratório pessoal de código" },
      { property: "og:description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/og-image.svg" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Arsenal Tech — Seu laboratório pessoal de código" },
      { name: "twitter:description", content: "Analise código, estude, pesquise e publique no GitHub em um só lugar." },
      { name: "twitter:image", content: "/og-image.svg" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;700&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR" className="dark">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function BackToHome() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (pathname === "/") return null;
  return (
    <Link
      to="/"
      aria-label="Voltar ao menu principal"
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 rounded-full border border-primary/50 bg-card/95 px-5 py-3 text-sm font-semibold text-foreground shadow-2xl shadow-black/25 backdrop-blur transition hover:bg-primary hover:text-primary-foreground hover:shadow-primary/20"
    >
      <ArrowLeft className="h-4 w-4" />
      Menu principal
    </Link>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => sub.subscription.unsubscribe();
  }, [router, queryClient]);
  return (
    <QueryClientProvider client={queryClient}>
      <Outlet />
      <SiteFooter />
      <Toaster theme="dark" position="top-right" richColors />
    </QueryClientProvider>
  );
}
