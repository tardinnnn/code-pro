export type Depth = "completo" | "parcial" | "basico";

export interface StackRow {
  stack: string;
  versions: string;
  frameworks: string;
  managers: string;
  depth: Depth;
  notes: string;
}

export const DEPTH_LABEL: Record<Depth, string> = {
  completo: "Completo",
  parcial: "Parcial",
  basico: "Básico",
};

export const DEPTH_HINT: Record<Depth, string> = {
  completo: "Detecção de framework, análise de segurança, refactor sugerido e Raio-X linha a linha.",
  parcial: "Análise de segurança e bugs com boa precisão; refactor sugerido pode ser mais genérico.",
  basico: "Leitura e explicação do código; detecção de padrões limitada a heurísticas gerais.",
};

export const COMPATIBILITY: StackRow[] = [
  {
    stack: "TypeScript / JavaScript",
    versions: "ES2015+ · TS 4.x e 5.x · Node 16–22",
    frameworks: "React 17–19, Next.js 12–15, Vue 2/3, Nuxt 3, Svelte 4/5, Angular 14+, Astro, Express, NestJS, Fastify",
    managers: "npm, pnpm, yarn (classic e berry), bun, deno",
    depth: "completo",
    notes: "Melhor cobertura da plataforma. Lê tsconfig, package.json, configs de build (Vite, Webpack, Turbopack) e arquivos de rota.",
  },
  {
    stack: "Python",
    versions: "3.8 – 3.13 (2.7 apenas leitura)",
    frameworks: "Django 3–5, FastAPI, Flask, Celery, SQLAlchemy, Pydantic v1/v2",
    managers: "pip + requirements.txt, poetry, pipenv, uv, conda (arquivo de ambiente)",
    depth: "completo",
    notes: "Detecta ORM, migrações e validação de entrada. Notebooks (.ipynb) são lidos apenas como texto.",
  },
  {
    stack: "Go",
    versions: "1.18+ (generics reconhecidos)",
    frameworks: "net/http, Gin, Echo, Fiber, gRPC, GORM",
    managers: "go modules (go.mod / go.sum)",
    depth: "parcial",
    notes: "Boa análise de concorrência e tratamento de erro. Não roda go vet nem staticcheck.",
  },
  {
    stack: "Java / Kotlin",
    versions: "Java 8–21 · Kotlin 1.6+",
    frameworks: "Spring Boot 2/3, Quarkus, Micronaut, Hibernate/JPA, Android SDK",
    managers: "Maven (pom.xml), Gradle (Groovy e Kotlin DSL)",
    depth: "parcial",
    notes: "Lê dependências declaradas, mas não resolve o grafo transitivo nem baixa artefatos.",
  },
  {
    stack: "PHP",
    versions: "7.4 – 8.3",
    frameworks: "Laravel 8–11, Symfony 6/7, WordPress (temas e plugins)",
    managers: "Composer",
    depth: "parcial",
    notes: "Cobre injeção de SQL, XSS e uploads inseguros. Código legado sem namespace tem detecção reduzida.",
  },
  {
    stack: "Ruby",
    versions: "2.7 – 3.3",
    frameworks: "Rails 6/7, Sinatra, Sidekiq",
    managers: "Bundler (Gemfile)",
    depth: "parcial",
    notes: "Boa leitura de controllers, models e migrations. Metaprogramação pesada reduz a precisão.",
  },
  {
    stack: "Rust",
    versions: "Edições 2018 e 2021",
    frameworks: "Axum, Actix, Tokio, Serde",
    managers: "Cargo (Cargo.toml)",
    depth: "basico",
    notes: "Explicação e revisão de lógica. Não valida borrow checker nem features condicionais.",
  },
  {
    stack: "C / C++ / C#",
    versions: "C++11+ · .NET 6–8",
    frameworks: "ASP.NET Core, Entity Framework, Qt (leitura)",
    managers: "NuGet, CMake, vcpkg (declaração)",
    depth: "basico",
    notes: "Foco em leitura, memória e validação de entrada. Sem análise de build ou macros expandidas.",
  },
  {
    stack: "SQL / Banco de dados",
    versions: "PostgreSQL 12+, MySQL 5.7/8, SQLite, SQL Server",
    frameworks: "Supabase (RLS), Prisma, Drizzle, TypeORM, Knex, migrations puras",
    managers: "arquivos .sql, pastas de migrations",
    depth: "completo",
    notes: "Verifica RLS, políticas, índices ausentes e concatenação de query insegura.",
  },
  {
    stack: "Infra e configuração",
    versions: "Docker, Compose v2, GitHub Actions, Terraform 1.x",
    frameworks: "Dockerfile, docker-compose.yml, workflows CI, nginx.conf, .env.example",
    managers: "—",
    depth: "parcial",
    notes: "Aponta segredos expostos, portas abertas e permissões amplas. Não executa plan/apply.",
  },
];

export interface MonorepoItem {
  item: string;
  supported: "sim" | "parcial" | "nao";
  detail: string;
}

export const MONOREPO_SUPPORT: MonorepoItem[] = [
  {
    item: "Leitura de todos os pacotes do repositório",
    supported: "sim",
    detail: "Cada arquivo é lido com o caminho completo relativo à raiz do .zip (ex.: apps/web/src/App.tsx), respeitando o limite de arquivos do plano.",
  },
  {
    item: "Detecção de workspaces declarados",
    supported: "sim",
    detail: "Reconhece workspaces em package.json, pnpm-workspace.yaml, turbo.json, nx.json, lerna.json, Cargo workspaces e módulos Gradle/Maven.",
  },
  {
    item: "Resolução real de dependências entre pacotes",
    supported: "parcial",
    detail: "Relaciona imports internos (@app/ui → packages/ui) quando os dois pacotes estão no .zip. Sem lockfile resolvido nem instalação de dependências.",
  },
  {
    item: "Leitura de configurações de build",
    supported: "parcial",
    detail: "Lê vite.config, next.config, tsconfig (incluindo paths e references), turbo.json e Dockerfile como texto. Não executa o build nem valida o grafo de tarefas.",
  },
  {
    item: "Análise cruzada entre front-end e back-end no mesmo repo",
    supported: "sim",
    detail: "Compara contratos de API, tipos compartilhados e variáveis de ambiente entre pacotes enviados juntos.",
  },
  {
    item: "Instalação de dependências, execução de testes ou build",
    supported: "nao",
    detail: "A análise é estática: nada é instalado nem executado. Resultados de testes e erros de compilação reais não são gerados.",
  },
  {
    item: "Submódulos Git e pacotes privados externos",
    supported: "nao",
    detail: "Conteúdo fora do .zip não é baixado. Envie os pacotes necessários dentro do arquivo para incluí-los na análise.",
  },
];
