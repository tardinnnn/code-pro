/**
 * Análise contextual estática de um projeto inteiro (roda no navegador, sobre os
 * arquivos extraídos do .zip). Nada é executado: apenas leitura e parsing de texto.
 *
 * Cobre: grafo de importações entre arquivos, arquivos órfãos, dependências
 * declaradas x usadas, configurações, monorepos (workspaces) e exclusões.
 */

export type Depth = "superficial" | "profunda";

export interface ProjectFile {
  path: string;
  content: string;
}

export interface Exclusion {
  path: string;
  reason: string;
}

export interface DependencyInfo {
  name: string;
  version: string;
  manager: string;
  kind: "runtime" | "dev" | "peer";
  declaredIn: string;
  used: boolean;
  warning?: string;
}

export interface ConfigInfo {
  path: string;
  category: string;
  detail: string;
}

export interface PackageInfo {
  name: string;
  dir: string;
  manifest: string;
  fileCount: number;
  internalDeps: string[];
}

export interface ProjectGraph {
  totalFiles: number;
  edges: Array<{ from: string; to: string }>;
  unresolved: Array<{ from: string; specifier: string }>;
  entryPoints: string[];
  orphans: string[];
  hubs: Array<{ path: string; incoming: number; outgoing: number }>;
  dependencies: DependencyInfo[];
  unusedDependencies: string[];
  configs: ConfigInfo[];
  monorepo: {
    isMonorepo: boolean;
    tool: string | null;
    patterns: string[];
    packages: PackageInfo[];
    crossPackageEdges: Array<{ from: string; to: string; via: string }>;
  };
  exclusions: Exclusion[];
  depth: Depth;
  notes: string[];
}

const JS_EXT = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".vue", ".svelte", ".astro"];

const CONFIG_MAP: Array<{ test: RegExp; category: string; detail: string }> = [
  { test: /(^|\/)package\.json$/, category: "Pacote", detail: "Dependências, scripts e workspaces do Node." },
  { test: /(^|\/)tsconfig[^/]*\.json$/, category: "TypeScript", detail: "Alvo, strictness e aliases de path." },
  { test: /(^|\/)vite\.config\.[tj]s$/, category: "Build", detail: "Plugins, aliases e configuração do bundler Vite." },
  { test: /(^|\/)(next|nuxt|astro|svelte|remix)\.config\.[tjm]s$/, category: "Build", detail: "Configuração do framework." },
  { test: /(^|\/)webpack\.config\.[tj]s$/, category: "Build", detail: "Pipeline de build Webpack." },
  { test: /(^|\/)tailwind\.config\.[tj]s$/, category: "Estilo", detail: "Tema, tokens e conteúdo escaneado pelo Tailwind." },
  { test: /(^|\/)eslint[^/]*\.(js|cjs|mjs|json)$/, category: "Qualidade", detail: "Regras de lint." },
  { test: /(^|\/)Dockerfile$/i, category: "Infra", detail: "Imagem, usuário e portas expostas." },
  { test: /(^|\/)docker-compose\.ya?ml$/, category: "Infra", detail: "Serviços, volumes e variáveis de ambiente." },
  { test: /\.github\/workflows\/[^/]+\.ya?ml$/, category: "CI", detail: "Pipeline de integração contínua." },
  { test: /(^|\/)\.env\.example$/, category: "Ambiente", detail: "Variáveis esperadas (o .env real é sempre excluído)." },
  { test: /(^|\/)(pnpm-workspace\.yaml|turbo\.json|nx\.json|lerna\.json)$/, category: "Monorepo", detail: "Declaração de workspaces." },
  { test: /(^|\/)requirements\.txt$/, category: "Pacote", detail: "Dependências Python." },
  { test: /(^|\/)pyproject\.toml$/, category: "Pacote", detail: "Metadados e dependências Python." },
  { test: /(^|\/)go\.mod$/, category: "Pacote", detail: "Módulo e dependências Go." },
  { test: /(^|\/)Cargo\.toml$/, category: "Pacote", detail: "Crate e dependências Rust." },
  { test: /(^|\/)composer\.json$/, category: "Pacote", detail: "Dependências PHP." },
  { test: /(^|\/)Gemfile$/, category: "Pacote", detail: "Dependências Ruby." },
  { test: /(^|\/)pom\.xml$/, category: "Pacote", detail: "Dependências Maven." },
  { test: /(^|\/)build\.gradle(\.kts)?$/, category: "Pacote", detail: "Dependências Gradle." },
  { test: /supabase\/config\.toml$/, category: "Backend", detail: "Configuração do backend/Supabase." },
];

function dirname(p: string) {
  const i = p.lastIndexOf("/");
  return i === -1 ? "" : p.slice(0, i);
}

function joinPath(base: string, rel: string) {
  const parts = (base ? base.split("/") : []).concat(rel.split("/"));
  const out: string[] = [];
  for (const part of parts) {
    if (!part || part === ".") continue;
    if (part === "..") out.pop();
    else out.push(part);
  }
  return out.join("/");
}

/** Extrai os specifiers importados de um arquivo (JS/TS/Python). */
function extractImports(path: string, content: string): string[] {
  const specs: string[] = [];
  const body = content.slice(0, 200_000);
  if (/\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|astro)$/i.test(path)) {
    const re = /(?:import\s[^'"]*from\s*|import\s*|export\s[^'"]*from\s*|require\s*\(\s*|import\s*\(\s*)['"]([^'"]+)['"]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) specs.push(m[1]);
  } else if (/\.py$/i.test(path)) {
    const re = /^\s*(?:from\s+([.\w]+)\s+import|import\s+([\w.]+))/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(body))) specs.push(m[1] ?? m[2]);
  }
  return specs;
}

/** Resolve um import relativo para um caminho real dentro do projeto. */
function resolveRelative(fromPath: string, spec: string, byPath: Map<string, ProjectFile>) {
  const base = joinPath(dirname(fromPath), spec);
  const candidates = [base, ...JS_EXT.map((e) => base + e), ...JS_EXT.map((e) => `${base}/index${e}`), `${base}.py`, `${base}/__init__.py`];
  return candidates.find((c) => byPath.has(c)) ?? null;
}

function packageNameOf(spec: string) {
  if (spec.startsWith("@")) return spec.split("/").slice(0, 2).join("/");
  return spec.split("/")[0];
}

function safeJson<T>(text: string): T | null {
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

interface PkgJson {
  name?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  workspaces?: string[] | { packages?: string[] };
}

const RISKY_VERSION = /^(\*|latest|next)$/;
const LEGACY: Record<string, { max: number; note: string }> = {
  react: { max: 16, note: "React 16 ou anterior: sem createRoot nem Suspense moderno." },
  vue: { max: 2, note: "Vue 2 saiu de suporte em 2023." },
  next: { max: 12, note: "Next 12 ou anterior: sem App Router e sem patches recentes." },
  webpack: { max: 4, note: "Webpack 4 não recebe correções de segurança." },
  express: { max: 3, note: "Express 3 é obsoleto." },
  typescript: { max: 3, note: "TypeScript 3.x é muito antigo para libs atuais." },
  "@angular/core": { max: 12, note: "Angular 12 ou anterior está fora do suporte LTS." },
};

function versionWarning(name: string, version: string): string | undefined {
  if (RISKY_VERSION.test(version.trim())) return "Versão não fixada (*/latest): builds podem quebrar sem aviso.";
  const major = Number(version.replace(/^[^\d]*/, "").split(".")[0]);
  const legacy = LEGACY[name];
  if (legacy && Number.isFinite(major) && major <= legacy.max) return legacy.note;
  return undefined;
}

export function buildProjectGraph(files: ProjectFile[], exclusions: Exclusion[], depth: Depth): ProjectGraph {
  // Zips do Windows podem trazer "\" como separador: normaliza pra "/" em tudo
  // (exibição, resolução de imports e detecção de configs).
  for (const f of files) f.path = f.path.replaceAll("\\", "/").replace(/^\.\//, "");
  for (const e of exclusions) e.path = e.path.replaceAll("\\", "/").replace(/^\.\//, "");
  const byPath = new Map(files.map((f) => [f.path, f]));
  const edges: Array<{ from: string; to: string }> = [];
  const unresolved: Array<{ from: string; specifier: string }> = [];
  const externalUsed = new Set<string>();
  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();

  for (const file of files) {
    for (const spec of extractImports(file.path, file.content)) {
      if (spec.startsWith(".")) {
        const target = resolveRelative(file.path, spec, byPath);
        if (target) {
          edges.push({ from: file.path, to: target });
          incoming.set(target, (incoming.get(target) ?? 0) + 1);
          outgoing.set(file.path, (outgoing.get(file.path) ?? 0) + 1);
        } else {
          unresolved.push({ from: file.path, specifier: spec });
        }
      } else if (!spec.startsWith("node:") && !spec.startsWith("/")) {
        externalUsed.add(packageNameOf(spec));
      }
    }
  }

  // Configurações
  const configs: ConfigInfo[] = [];
  for (const file of files) {
    const hit = CONFIG_MAP.find((c) => c.test.test(file.path));
    if (hit) configs.push({ path: file.path, category: hit.category, detail: hit.detail });
  }

  // Dependências declaradas
  const dependencies: DependencyInfo[] = [];
  const manifests = files.filter((f) => /(^|\/)package\.json$/.test(f.path));
  for (const manifest of manifests) {
    const pkg = safeJson<PkgJson>(manifest.content);
    if (!pkg) continue;
    const groups: Array<["runtime" | "dev" | "peer", Record<string, string> | undefined]> = [
      ["runtime", pkg.dependencies],
      ["dev", pkg.devDependencies],
      ["peer", pkg.peerDependencies],
    ];
    for (const [kind, group] of groups) {
      if (!group) continue;
      if (kind !== "runtime" && depth === "superficial") continue;
      for (const [name, version] of Object.entries(group)) {
        dependencies.push({
          name,
          version,
          manager: "npm/package.json",
          kind,
          declaredIn: manifest.path,
          used: externalUsed.has(name),
          warning: versionWarning(name, String(version)),
        });
      }
    }
  }
  for (const req of files.filter((f) => /(^|\/)requirements\.txt$/.test(f.path))) {
    for (const line of req.content.split("\n")) {
      const t = line.trim();
      if (!t || t.startsWith("#") || t.startsWith("-")) continue;
      const [name, version] = t.split(/[=><~!]+/);
      dependencies.push({
        name: name.trim(),
        version: version?.trim() || "sem pin",
        manager: "pip/requirements.txt",
        kind: "runtime",
        declaredIn: req.path,
        used: externalUsed.has(name.trim().toLowerCase()) || externalUsed.has(name.trim()),
        warning: version ? undefined : "Sem versão fixada: instalação pode variar entre ambientes.",
      });
    }
  }
  for (const mod of files.filter((f) => /(^|\/)go\.mod$/.test(f.path))) {
    const re = /^\s*([\w./-]+)\s+(v[\w.\-+]+)/gm;
    let m: RegExpExecArray | null;
    while ((m = re.exec(mod.content))) {
      if (m[1] === "module" || m[1] === "go") continue;
      dependencies.push({ name: m[1], version: m[2], manager: "go modules", kind: "runtime", declaredIn: mod.path, used: true });
    }
  }

  const unusedDependencies = dependencies
    .filter((d) => d.kind === "runtime" && !d.used && d.manager.startsWith("npm"))
    .map((d) => d.name);

  // Monorepo
  const rootPkg = safeJson<PkgJson>(byPath.get("package.json")?.content ?? "");
  const wsField = Array.isArray(rootPkg?.workspaces) ? rootPkg?.workspaces : rootPkg?.workspaces?.packages;
  const patterns: string[] = wsField ? [...wsField] : [];
  let tool: string | null = patterns.length ? "npm/yarn workspaces" : null;
  const pnpmWs = files.find((f) => f.path.endsWith("pnpm-workspace.yaml"));
  if (pnpmWs) {
    tool = "pnpm workspaces";
    for (const m of pnpmWs.content.matchAll(/^\s*-\s*['"]?([^'"\n]+)['"]?/gm)) patterns.push(m[1].trim());
  }
  if (files.some((f) => f.path.endsWith("turbo.json"))) tool = tool ? `${tool} + Turborepo` : "Turborepo";
  if (files.some((f) => f.path.endsWith("nx.json"))) tool = tool ? `${tool} + Nx` : "Nx";
  if (files.some((f) => f.path.endsWith("lerna.json"))) tool = tool ? `${tool} + Lerna` : "Lerna";

  const packages: PackageInfo[] = [];
  for (const manifest of manifests) {
    if (manifest.path === "package.json") continue;
    const dir = dirname(manifest.path);
    const pkg = safeJson<PkgJson>(manifest.content);
    packages.push({
      name: pkg?.name ?? dir,
      dir,
      manifest: manifest.path,
      fileCount: files.filter((f) => f.path.startsWith(`${dir}/`)).length,
      internalDeps: [],
    });
  }
  const crossPackageEdges: Array<{ from: string; to: string; via: string }> = [];
  if (packages.length) {
    const dirOf = (p: string) => packages.find((pk) => p.startsWith(`${pk.dir}/`))?.name;
    for (const e of edges) {
      const a = dirOf(e.from);
      const b = dirOf(e.to);
      if (a && b && a !== b && !crossPackageEdges.some((c) => c.from === a && c.to === b)) {
        crossPackageEdges.push({ from: a, to: b, via: e.to });
      }
    }
    for (const pk of packages) {
      pk.internalDeps = crossPackageEdges.filter((c) => c.from === pk.name).map((c) => c.to);
    }
  }
  const isMonorepo = Boolean(tool) || packages.length > 1;

  // Entradas e órfãos
  const ENTRY = /(^|\/)(main|index|app|server|manage|__init__|__root)\.[\w]+$/;
  const entryPoints = files
    .filter((f) => ENTRY.test(f.path) || /^src\/routes\//.test(f.path) || /^(app|pages)\//.test(f.path))
    .map((f) => f.path)
    .slice(0, 40);

  const codeFiles = files.filter((f) => /\.(ts|tsx|js|jsx|mjs|cjs|py|vue|svelte|astro)$/i.test(f.path));
  const orphans = codeFiles
    .filter((f) => !incoming.get(f.path) && !entryPoints.includes(f.path) && !/\.(config|test|spec)\./.test(f.path))
    .map((f) => f.path);

  const hubs = [...incoming.entries()]
    .map(([path, inc]) => ({ path, incoming: inc, outgoing: outgoing.get(path) ?? 0 }))
    .sort((a, b) => b.incoming - a.incoming)
    .slice(0, depth === "profunda" ? 12 : 5);

  const notes: string[] = [];
  notes.push(
    depth === "superficial"
      ? "Profundidade superficial: dependências de runtime e arquivos de entrada. Devs, peers e cadeia transitiva ficam de fora."
      : "Profundidade profunda: inclui devDependencies, peerDependencies, arquivos secundários e a cadeia de imports transitiva.",
  );
  if (unresolved.length) notes.push(`${unresolved.length} import(s) relativo(s) não resolvido(s) — arquivo ausente no .zip ou alias de path não declarado.`);
  if (!manifests.length) notes.push("Nenhum package.json encontrado: a análise de dependências ficou limitada aos imports do código.");

  return {
    totalFiles: files.length,
    edges,
    unresolved,
    entryPoints,
    orphans,
    hubs,
    dependencies,
    unusedDependencies,
    configs,
    monorepo: { isMonorepo, tool, patterns, packages, crossPackageEdges },
    exclusions,
    depth,
    notes,
  };
}

/** Resumo textual do grafo, enviado junto ao código para a IA usar como contexto. */
export function graphDigest(g: ProjectGraph): string {
  const lines: string[] = [];
  lines.push(`Arquivos analisados: ${g.totalFiles} · Profundidade: ${g.depth}`);
  lines.push(`Relações entre arquivos (imports internos resolvidos): ${g.edges.length}`);
  if (g.hubs.length) lines.push(`Arquivos mais importados: ${g.hubs.map((h) => `${h.path} (${h.incoming}x)`).join(", ")}`);
  if (g.entryPoints.length) lines.push(`Entradas/rotas: ${g.entryPoints.slice(0, 15).join(", ")}`);
  if (g.orphans.length) lines.push(`Possíveis arquivos órfãos (ninguém importa): ${g.orphans.slice(0, 20).join(", ")}`);
  if (g.unresolved.length) lines.push(`Imports não resolvidos: ${g.unresolved.slice(0, 15).map((u) => `${u.from} → ${u.specifier}`).join(", ")}`);
  if (g.dependencies.length) {
    lines.push(`Dependências declaradas: ${g.dependencies.slice(0, 60).map((d) => `${d.name}@${d.version}`).join(", ")}`);
    const warn = g.dependencies.filter((d) => d.warning);
    if (warn.length) lines.push(`Alertas de versão: ${warn.map((d) => `${d.name}@${d.version} (${d.warning})`).join(" | ")}`);
    if (g.unusedDependencies.length) lines.push(`Declaradas mas nunca importadas: ${g.unusedDependencies.join(", ")}`);
  }
  if (g.configs.length) lines.push(`Configurações: ${g.configs.map((c) => `${c.path} [${c.category}]`).join(", ")}`);
  if (g.monorepo.isMonorepo) {
    lines.push(`Monorepo: ${g.monorepo.tool ?? "múltiplos pacotes"} · pacotes: ${g.monorepo.packages.map((p) => `${p.name} (${p.fileCount} arq.)`).join(", ")}`);
    if (g.monorepo.crossPackageEdges.length) {
      lines.push(`Dependências entre pacotes: ${g.monorepo.crossPackageEdges.map((c) => `${c.from} → ${c.to}`).join(", ")}`);
    }
  }
  if (g.exclusions.length) lines.push(`Excluídos da leitura: ${g.exclusions.length} caminhos (build, node_modules, .git, .env, binários, limite do plano).`);
  return lines.join("\n");
}
