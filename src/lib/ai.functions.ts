import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeCategory } from "@/lib/dictionary-categories";

/** Tokens normalizados: minúsculas, sem acentos/pontuação e com plural básico reduzido (erros→erro, hooks→hook). */
function titleTokens(s: string): string[] {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => (t.length > 3 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t));
}

/** Chave de comparação de títulos (forma única normalizada). */
function normalizeTitleKey(s: string) {
  return titleTokens(s).join(" ");
}

function tokenJaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const t of a) if (b.has(t)) inter++;
  return inter / (a.size + b.size - inter);
}

/**
 * Remove verbetes que já existem no dicionário por slug/título exatos ou por
 * similaridade alta de tokens (Jaccard ≥ 0.6 no título ou no slug). Evita
 * duplicatas do tipo "ausência de tratamento de erro(s)" ou o mesmo erro do
 * Git com título/slug reescritos a cada nova análise. Falha aberta: se a
 * leitura falhar, mantém as entradas.
 */
async function filterExistingDictionaryEntries<T extends { slug: string; title: string }>(
  db: { from: (table: string) => any },
  entries: T[],
): Promise<T[]> {
  if (!entries.length) return entries;
  try {
    const { data } = await db.from("dictionary_entries").select("slug,title").limit(5000);
    const rows: Array<{ slug: string; title: string }> = data ?? [];
    const slugs = new Set<string>(rows.map((r) => r.slug));
    const titles = new Set<string>(rows.map((r) => normalizeTitleKey(r.title ?? "")));
    const existing = rows.map((r) => ({
      titleTokens: new Set(titleTokens(r.title ?? "")),
      slugTokens: new Set((r.slug ?? "").split("-").filter(Boolean)),
    }));
    return entries.filter((e) => {
      if (slugs.has(e.slug) || titles.has(normalizeTitleKey(e.title))) return false;
      const eTitle = new Set(titleTokens(e.title));
      const eSlug = new Set(e.slug.split("-").filter(Boolean));
      return !existing.some(
        (x) => tokenJaccard(eTitle, x.titleTokens) >= 0.6 || tokenJaccard(eSlug, x.slugTokens) >= 0.6,
      );
    });
  } catch {
    return entries;
  }
}

const AnalyzeInput = z.object({
  code: z.string().min(1).max(200_000),
  filename: z.string().optional(),
  /** Resumo estático do projeto (grafo de imports, dependências, configs, monorepo). */
  projectContext: z.string().max(20_000).optional(),
  depth: z.enum(["superficial", "profunda"]).optional(),
});

export interface AnalysisResult {
  detected_language: string;
  ecosystem: {
    framework?: string;
    styling?: string;
    database?: string;
    other?: string[];
  };
  summary: string;
  prerequisites: Array<{ title: string; why: string; steps: Array<{ step: string; command?: string }>; check_command?: string }>;
  security_issues: Array<{ severity: "alta" | "media" | "baixa"; title: string; description: string; line?: number }>;
  bugs: Array<{ severity: "alta" | "media" | "baixa"; title: string; description: string; line?: number }>;
  refactor_suggestions: Array<{ title: string; original: string; improved: string; explanation: string }>;
  raio_x: Array<{ line?: number; snippet: string; explanation: string }>;
  errors_found: Array<{ title: string; description: string; how_to_fix: string; slug: string }>;
  new_concepts: Array<{ title: string; description: string; slug: string }>;
  purpose?: string;
  technologies?: Array<{ name: string; role: string }>;
  operational_impact?: string;
  visual_impact?: string;
  line_by_line?: Array<{ line: number; code: string; explanation: string; implication: string }>;
  knowledge_required?: Array<{ title: string; category: string; description: string; slug: string }>;
  study_questions?: Array<{ question: string; options: string[]; correct_index: number; explanation: string; concept?: string; difficulty?: string }>;
  question_set_slug?: string;
  report?: {
    title?: string; module?: string; category?: string; level?: string;
    problem_solved?: string; central_theme?: string;
    tech_table?: Array<{ name: string; role: string; prior_knowledge: string }>;
    backend_impact?: string; frontend_db_impact?: string; execution_requirements?: string;
    commented_code?: string; critique?: string; refactored_code?: string;
    study_path?: Array<{ title: string; description: string }>;
  };
}

export const analyzeCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => AnalyzeInput.parse(input))
  .handler(async ({ data, context }): Promise<AnalysisResult> => {
    const { consumeQuota } = await import("./billing.server");
    await consumeQuota(context.userId, "analysis");
    const { callAIJson } = await import("./ai-gateway.server");
    const system = `Analise completamente todo o projeto e identifique TODOS os bugs, erros, falhas, comportamentos inesperados e possíveis problemas existentes na aplicação.

Seu objetivo é realizar uma auditoria técnica profunda no sistema inteiro, corrigindo problemas de lógica, frontend, backend, integração, renderização, estado, banco de dados, responsividade e performance.

Antes de modificar qualquer coisa:
- Analise toda a estrutura do projeto
- Analise rotas
- Analise componentes
- Analise hooks
- Analise estados globais
- Analise integrações
- Analise Supabase
- Analise APIs
- Analise banco de dados
- Analise autenticação
- Analise permissões
- Analise carregamentos
- Analise console errors
- Analise warnings
- Analise logs
- Analise comportamento da interface
- Analise responsividade
- Analise possíveis falhas silenciosas
- Analise segurança básica
- Analise fluxos completos do sistema

Identifique e corrija:
- Bugs visuais
- Bugs de navegação
- Erros de console
- Warnings
- Loops infinitos
- Problemas de renderização
- Re-renderizações desnecessárias
- Falhas de autenticação
- Problemas de sessão
- Problemas de permissões
- Problemas de loading
- Problemas de estado
- Problemas de sincronização
- Problemas de responsividade
- Problemas de formulários
- Problemas de validação
- Problemas em chamadas API
- Problemas em queries Supabase
- Problemas de realtime
- Problemas de cache
- Problemas de tipagem
- Problemas de imports
- Problemas de dependências
- Problemas de performance
- Problemas de UX
- Problemas mobile
- Problemas de acessibilidade
- Memory leaks
- Requests duplicados
- Condições de corrida
- Falhas silenciosas
- Tratamento incorreto de erros
- Quebras em edge cases

Verifique especialmente:
- Fluxos de login/logout
- Persistência de sessão
- Proteção de rotas
- Navegação entre páginas
- CRUDs completos
- Uploads
- Modais
- Estados assíncronos
- Atualizações em tempo real
- Compatibilidade mobile
- Responsividade geral
- Componentes reutilizáveis
- Integrações externas
- Webhooks
- Fluxos críticos do sistema

Durante a análise:
1. Liste os problemas encontrados
2. Explique a causa de cada problema
3. Explique o impacto no sistema
4. Corrija utilizando boas práticas modernas
5. Garanta que a correção não quebre funcionalidades existentes

Regras importantes:
- NÃO remover funcionalidades sem necessidade
- NÃO alterar design sem motivo
- NÃO criar soluções temporárias ou gambiarra
- Sempre aplicar soluções profissionais
- Priorizar estabilidade, segurança e confiabilidade
- Garantir código limpo e sustentável
- Melhorar tratamento de erros em toda aplicação
- Validar edge cases importantes
- Garantir compatibilidade mobile e desktop

Após finalizar:
- Faça uma nova varredura completa
- Verifique se ainda existem erros
- Verifique possíveis regressões
- Garanta estabilidade geral do sistema

O resultado final deve deixar a aplicação:
- Estável
- Confiável
- Sem erros visíveis
- Sem warnings desnecessários
- Sem bugs críticos
- Fluida
- Responsiva
- Profissional
- Pronta para produção

Responda SEMPRE em português do Brasil e em JSON válido no schema pedido.
Detecte automaticamente a linguagem/tecnologia do código enviado.
Slugs devem ser kebab-case sem acentos.
A análise de segurança é baseada em IA + heurísticas estáticas, não executa o código e não substitui auditoria profissional.`;

    const contextBlock = data.projectContext
      ? `\nMAPA ESTÁTICO DO PROJETO (gerado antes desta análise: grafo de imports, dependências declaradas, configurações, monorepo e exclusões). Use-o para raciocinar sobre relações entre arquivos, dependências e configuração — cite caminhos concretos quando apontar problemas:\n${data.projectContext}\n`
      : "";

    const user = `Arquivo: ${data.filename ?? "snippet"}
Profundidade solicitada: ${data.depth ?? "superficial"}
${contextBlock}
Analise o código abaixo com um "Raio-X" profissional. Retorne JSON com este formato exato:
{
  "detected_language": "string (ex: TypeScript/React, Python, PHP, ...)",
  "ecosystem": { "framework": "...", "styling": "...", "database": "...", "other": ["..."] },
  "summary": "resumo em 2-4 frases do que o código faz",
  "prerequisites": [{"title":"Ex: Python 3.10+ instalado","why":"por que é necessário","check_command":"python --version","steps":[{"step":"Baixe em python.org","command":"..."},{"step":"..."}]}],
  "security_issues": [{"severity":"alta|media|baixa","title":"...","description":"conciso, 1-3 frases","line":123}],
  "bugs": [{"severity":"alta|media|baixa","title":"...","description":"conciso, 1-3 frases","line":123}],
  "refactor_suggestions": [{"title":"...","original":"trecho atual","improved":"trecho otimizado","explanation":"por quê"}],
  "raio_x": [{"line":10,"snippet":"useEffect(...)","explanation":"o que faz e por que foi usado aqui"}],
  "errors_found": [{"title":"...","description":"detalhado","how_to_fix":"passo a passo","slug":"kebab-case"}],
  "new_concepts": [{"title":"...","description":"explicação simples","slug":"kebab-case"}],
  "purpose": "explicação detalhada (1-3 parágrafos) do que este bloco faz e qual problema resolve",
  "technologies": [{"name":"React","role":"papel desta tecnologia no código"}],
  "operational_impact": "o que este código/modificação causa operacionalmente: fluxo de dados, chamadas, estado, banco, performance",
  "visual_impact": "o que muda visualmente para quem usa o sistema (telas, componentes, comportamento). Se não houver efeito visual, diga isso",
  "line_by_line": [{"line":1,"code":"linha exata","explanation":"o que esta linha faz","implication":"o que ela implica no bloco como um todo"}],
  "knowledge_required": [{"title":"Hooks do React","category":"conceito|erro|tema|linguagem|ferramenta|framework|snippet|banco-de-dados|testes|boas-praticas|cheat-sheet|glossario|caso-de-estudo|processo|carreira","description":"explicação didática em markdown (com ### subtítulos e exemplo de código) do que precisa saber","slug":"kebab-case"}],
  "study_questions": [{"question":"Começa com maiúscula","options":["a","b","c","d"],"correct_index":0,"explanation":"por que a correta é correta","concept":"conceito testado","difficulty":"facil|media|dificil"}],
  "report": {
    "title": "título curto do que o código é (ex: Calculadora Financeira)",
    "module": "módulo de estudo (ex: Python & Lógica de Programação)",
    "category": "categoria principal (ex: Conceito, Framework, Banco de Dados)",
    "level": "Iniciante|Iniciante+|Intermediário|Avançado",
    "problem_solved": "problema que o código resolve, 1-3 frases",
    "central_theme": "tema técnico central, 1-2 frases",
    "tech_table": [{"name":"Python 3.x","role":"função no código","prior_knowledge":"conhecimento prévio necessário"}],
    "backend_impact": "impacto em backend e lógica de negócio",
    "frontend_db_impact": "impacto em frontend e banco de dados",
    "execution_requirements": "ferramentas e versões necessárias para executar",
    "commented_code": "o código INTEGRAL com um comentário explicativo (na sintaxe de comentário da linguagem) em cada linha relevante, agrupado em blocos numerados",
    "critique": "crítica do código original do ponto de vista de clean code e produção",
    "refactored_code": "versão completa otimizada e refatorada, padrão de produção",
    "study_path": [{"title":"Estruturas Condicionais","description":"o que estudar, 1-2 frases"}]
  }
}
"line_by_line" deve cobrir TODAS as linhas relevantes do código (ignore só linhas vazias e chaves isoladas), até 120 itens.
"knowledge_required": 4-8 itens com o que se estuda para escrever um código assim ou semelhante, cada um na categoria mais adequada.
"study_questions": 5-8 questões de múltipla escolha sobre esses conhecimentos, 4 opções sem prefixo de letra.
Inclua pelo menos 3-6 itens em "raio_x" e todos os pré-requisitos relevantes para executar este código do zero.
Quando o mapa do projeto estiver presente, comente explicitamente as relações entre arquivos, dependências obsoletas/não usadas, configurações relevantes e, em monorepos, o acoplamento entre pacotes.
CÓDIGO:
\`\`\`
${data.code.slice(0, 60_000)}
\`\`\``;

    const [result, report, commented] = await Promise.all([
      callAIJson<AnalysisResult>([
        { role: "system", content: system },
        { role: "user", content: user },
      ]),
      buildReportFields(data.code).catch(() => null),
      buildCommentedCode(data.code).catch(() => null),
    ]);
    result.report = { ...(result.report ?? {}), ...(report ?? {}) };
    if (commented) result.report.commented_code = commented;
    if (report?.refactor_why) {
      result.report.critique = `${result.report.critique ?? ""}\n\nPor que as modificações: ${report.refactor_why}`.trim();
    }

    // Persist to history
    await context.supabase.from("analysis_history").insert({
      user_id: context.userId,
      title: data.filename ?? "Snippet",
      detected_language: result.detected_language,
      kind: "snippet",
      result: result as never,
    });

    // Auto-populate dictionary with new errors + concepts
    const entries = [
      ...result.errors_found.map((e) => ({
        type: "erro" as const,
        title: e.title,
        slug: e.slug,
        language: result.detected_language,
        summary: e.description.slice(0, 200),
        content: `${e.description}\n\n**Como corrigir:**\n${e.how_to_fix}`,
        tags: [result.detected_language].filter(Boolean),
        created_by: context.userId,
      })),
      ...result.new_concepts.map((c) => ({
        type: "conceito" as const,
        title: c.title,
        slug: c.slug,
        language: result.detected_language,
        summary: c.description.slice(0, 200),
        content: c.description,
        tags: [result.detected_language].filter(Boolean),
        created_by: context.userId,
      })),
      ...(result.knowledge_required ?? []).map((k) => ({
        type: normalizeCategory(k.category),
        title: k.title,
        slug: k.slug,
        language: result.detected_language,
        summary: k.description.replace(/[#*`]/g, "").slice(0, 200),
        content: k.description,
        tags: [result.detected_language, "estudo"].filter(Boolean),
        created_by: context.userId,
      })),
    ].filter((e) => e.slug && e.title);
    if (entries.length) {
      const freshEntries = await filterExistingDictionaryEntries(context.supabase, entries);
      if (freshEntries.length) {
        await context.supabase.from("dictionary_entries").upsert(freshEntries, { onConflict: "slug", ignoreDuplicates: true });
      }
    }

    // Cria automaticamente um conjunto na Biblioteca de questões
    const qs = (result.study_questions ?? []).filter((q) => Array.isArray(q.options) && q.options.length >= 2);
    if (qs.length) {
      const base = (data.filename ?? "snippet").split("/").pop()!.replace(/\.[^.]+$/, "");
      const slug = `estudo-${base.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${Date.now().toString(36)}`;
      const questions = qs.map((q) => {
        const options = q.options.map((o) => String(o).replace(/^\s*[A-Da-d][).:-]\s*/, "").trim());
        const idx = Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index < options.length ? q.correct_index : 0;
        const t = String(q.question ?? "").trim();
        return { kind: "multipla_escolha", question: t.charAt(0).toUpperCase() + t.slice(1), options, correct_index: idx, correct_answer: options[idx], explanation: q.explanation, concept: q.concept, difficulty: q.difficulty ?? "media" };
      });
      const topic = `Estudo: ${result.detected_language} — ${base}`;
      // Dedupe: mesmo tópico de estudo já vira conjunto existente em vez de duplicar a cada análise do mesmo arquivo.
      const { data: existingSet } = await context.supabase
        .from("question_sets")
        .select("slug")
        .eq("topic", topic)
        .maybeSingle();
      if (existingSet?.slug) {
        result.question_set_slug = existingSet.slug;
      } else {
        const { error } = await context.supabase.from("question_sets").insert({
          topic,
          slug,
          language: result.detected_language,
          subject: (result.knowledge_required ?? []).map((k) => k.title).slice(0, 3).join(", ") || null,
          questions: questions as never,
          created_by: context.userId,
        });
        if (!error) result.question_set_slug = slug;
      }
    }

    return result;
  });

const QuizInput = z.object({ code: z.string().min(1).max(60_000), language: z.string().optional(), mode: z.enum(["code", "topic"]).optional() });

export interface QuizResult {
  easy: Array<{ question: string; options: string[]; correct_index: number; explanation: string }>;
  real_world: Array<{ question: string; options: string[]; correct_index: number; explanation: string }>;
  challenges: Array<{ title: string; instructions: string; starter_code: string; expected_behavior: string }>;
}

export const generateQuiz = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => QuizInput.parse(input))
  .handler(async ({ data, context }): Promise<QuizResult> => {
    const { consumeQuota } = await import("./billing.server");
    await consumeQuota(context.userId, "quiz");
    const { callAIJson } = await import("./ai-gateway.server");
    const result = await callAIJson<QuizResult>([
      {
        role: "system",
        content: "Você cria estudos dirigidos em português BR sobre código. Retorne JSON válido.",
      },
      {
        role: "user",
        content: `${data.mode === "topic" ? `Gere um estudo dirigido em 3 níveis sobre o TEMA/CONCEITO abaixo (contexto/linguagem: ${data.language ?? "geral"}). As questões devem ensinar o conceito com exemplos de código quando fizer sentido.` : `Gere um estudo dirigido em 3 níveis para o código abaixo (linguagem: ${data.language ?? "detecte"}).`}
Formato JSON:
{
  "easy": [3 questões de múltipla escolha (4 opções) sobre conceitos básicos, cada uma com {question, options[4], correct_index (0-3), explanation}],
  "real_world": [2 questões de cenário real do dia a dia, mesmo formato],
  "challenges": [2 desafios práticos com {title, instructions, starter_code, expected_behavior}]
}
${data.mode === "topic" ? "TEMA" : "CÓDIGO"}:
\`\`\`
${data.code.slice(0, 30_000)}
\`\`\``,
      },
    ]);
    return result;
  });

const ResearchInput = z.object({ topic: z.string().min(2).max(200) });

export interface ResearchResult {
  title: string;
  slug: string;
  summary: string;
  content: string;
  tags: string[];
  language?: string;
}

export const researchTopic = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ResearchInput.parse(input))
  .handler(async ({ data, context }): Promise<ResearchResult> => {
    const { consumeQuota } = await import("./billing.server");
    await consumeQuota(context.userId, "research");
    const { callAIJson } = await import("./ai-gateway.server");
    const result = await callAIJson<ResearchResult>([
      {
        role: "system",
        content:
          "Você escreve estudos técnicos diretos, concretos e MUITO bem formatados em português BR. Retorne JSON. Seja objetivo: nada de encher linguiça.",
      },
      {
        role: "user",
        content: `Gere um estudo direto sobre: "${data.topic}".
Regras de formatação do campo "content" (markdown):
- Use exatamente estas seções em H2: "## O que é", "## Como funciona", "## Quando usar", "## Exemplo de código", "## Erros comuns", "## Referências".
- Subtópicos em H3 ("### ..."). NUNCA use um parágrafo solto terminando em ":" como título — todo título de tópico deve ser um cabeçalho markdown (## ou ###).
- Parágrafos CURTOS (2-4 linhas), separados por linha em branco. Nunca um parágrafo gigante.
- Use listas com marcadores para enumerações e **negrito** nos termos-chave.
- TODO exemplo de código em bloco markdown com a linguagem declarada (\`\`\`javascript, \`\`\`python, \`\`\`bash...). Nunca código solto no meio do parágrafo.
- Inclua pelo menos 2 blocos de código comentados na seção de exemplo.
- Em "## Erros comuns", uma lista com o erro em negrito e a correção logo abaixo.
JSON:
{
  "title": "Título limpo do tema",
  "slug": "kebab-case sem acentos, curto e único",
  "summary": "1-2 frases de resumo",
  "content": "markdown seguindo as regras acima",
  "tags": ["tag1","tag2"],
  "language": "linguagem principal se aplicável"
}`,
      },
    ]);

    const cap = (s: string) => {
      const t = String(s ?? "").trim();
      return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
    };
    result.title = cap(result.title);
    result.summary = cap(result.summary);

    const temaEntry = {
      type: "tema",
      title: result.title,
      slug: result.slug,
      language: result.language ?? null,
      summary: result.summary,
      content: result.content,
      tags: result.tags,
      created_by: context.userId,
    };
    const freshTema = await filterExistingDictionaryEntries(context.supabase, [temaEntry]);
    if (freshTema.length) {
      await context.supabase.from("dictionary_entries").upsert(freshTema, { onConflict: "slug" });
    }
    return result;

  });

const ErrorDoctorInput = z.object({ message: z.string().min(1).max(10_000) });

export interface ErrorDoctorResult {
  what_happened: string;
  step_by_step: Array<{ step: string; command?: string }>;
  slug: string;
  title: string;
}

export const gitDoctor = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ErrorDoctorInput.parse(input))
  .handler(async ({ data, context }): Promise<ErrorDoctorResult> => {
    const { consumeQuota } = await import("./billing.server");
    await consumeQuota(context.userId, "git_doctor");
    const { callAIJson } = await import("./ai-gateway.server");
    const result = await callAIJson<ErrorDoctorResult>([
      { role: "system", content: "Você é o Git Doctor. Traduz erros de Git/terminal em português simples. Retorne JSON." },
      {
        role: "user",
        content: `Explique este erro e dê a solução:
"""
${data.message}
"""
JSON:
{
  "title": "nome curto do erro",
  "slug": "kebab-case",
  "what_happened": "explicação em português simples (2-4 frases)",
  "step_by_step": [{"step":"...","command":"comando exato se aplicável"}]
}`,
      },
    ]);

    const erroEntry = {
      type: "erro",
      title: result.title,
      slug: result.slug,
      language: "git",
      summary: result.what_happened.slice(0, 200),
      content: `${result.what_happened}\n\n**Passo a passo:**\n${result.step_by_step.map((s, i) => `${i + 1}. ${s.step}${s.command ? `\n\n\`\`\`bash\n${s.command}\n\`\`\`` : ""}`).join("\n\n")}`,
      tags: ["git", "erro"],
      created_by: context.userId,
    };
    const freshErro = await filterExistingDictionaryEntries(context.supabase, [erroEntry]);
    if (freshErro.length) {
      await context.supabase.from("dictionary_entries").upsert(freshErro, { onConflict: "slug", ignoreDuplicates: true });
    }

    return result;
  });

const QUESTION_MODES = ["multipla_escolha", "dia_a_dia", "escrita", "mista"] as const;
export type QuestionMode = (typeof QUESTION_MODES)[number];

const QuestionSetInput = z.object({
  topic: z.string().min(2).max(120),
  language: z.string().max(60).optional(),
  subject: z.string().max(120).optional(),
  source_text: z.string().optional(),
  mode: z.enum(QUESTION_MODES),
  count: z.union([z.literal(5), z.literal(10), z.literal(15)]),
});

export type QuestionItem =
  | {
      kind: "multipla_escolha" | "dia_a_dia";
      question: string;
      options: string[];
      correct_index: number;
      correct_answer?: string;
      explanation: string;
      difficulty: "facil" | "media" | "dificil";
      concept: string;
    }
  | {
      kind: "escrita";
      question: string;
      context?: string;
      answer_format?: "codigo" | "texto";
      code_language?: string;
      expected_answer: string;
      rubric: string[];
      explanation: string;
      difficulty: "facil" | "media" | "dificil";
      concept: string;
    };


export interface QuestionSetResult {
  slug: string;
  topic: string;
  language?: string;
  subject?: string;
  mode: QuestionMode;
  questions: QuestionItem[];
}

const MODE_LABEL: Record<QuestionMode, string> = {
  multipla_escolha: "múltipla escolha (fixação de conceitos)",
  dia_a_dia: "cenários reais do dia a dia do desenvolvedor",
  escrita: "questões abertas em que o usuário escreve a solução",
  mista: "mistura equilibrada dos três tipos",
};

export const generateQuestionSet = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => QuestionSetInput.parse(i))
  .handler(async ({ data, context }): Promise<QuestionSetResult> => {
    const { consumeQuota } = await import("./billing.server");
    await consumeQuota(context.userId, "questions");
    const { callAIJson } = await import("./ai-gateway.server");
    const result = await callAIJson<QuestionSetResult>([
      {
        role: "system",
        content:
          "Você cria bancos de questões técnicas em português BR. Retorne JSON válido e realista. A correção precisa ser IMPECÁVEL: a explicação deve justificar exatamente a alternativa marcada como correta.",
      },
      {
        role: "user",
        content: `Gere EXATAMENTE ${data.count} questões sobre "${data.topic}"${data.language ? ` (linguagem: ${data.language})` : ""}${data.subject ? ` (assunto: ${data.subject})` : ""}.
Modo: ${MODE_LABEL[data.mode]}.
Regras por "kind":
- "multipla_escolha": 4 opções, 1 correta, explicação curta.
- "dia_a_dia": problema realista de dia a dia, 4 opções, 1 correta, explicação prática.
- "escrita": pergunta aberta pedindo que o usuário escreva a solução.
  * Se o tema envolve programação, a resposta DEVE ser código: "answer_format":"codigo", "code_language":"<linguagem em minúsculo, ex: javascript, python>" e "expected_answer" contendo um bloco markdown \`\`\`linguagem com o código completo e comentado.
  * Se for conceitual (não programável), use "answer_format":"texto".
  * Sempre forneça "rubric" (3-5 critérios objetivos de avaliação).
OBRIGATÓRIO para múltipla escolha e dia a dia:
- "options" é um array de 4 strings SEM letras/prefixos (não escreva "A)" nem "1.").
- "correct_index" é o índice (0 a 3) da opção correta dentro de "options".
- "correct_answer" é o TEXTO EXATO, caractere por caractere, da opção correta (deve ser igual a options[correct_index]).
- Antes de responder, confira: options[correct_index] === correct_answer e a "explanation" defende essa mesma opção.
${data.mode === "mista" ? "Distribua igualmente entre os três kinds." : `Todas as questões devem usar kind = "${data.mode === "multipla_escolha" ? "multipla_escolha" : data.mode === "dia_a_dia" ? "dia_a_dia" : "escrita"}".`}
Distribua dificuldade entre facil/media/dificil. Para cada questão preencha "concept" com o conceito-chave testado.
Todo enunciado ("question") DEVE começar com letra maiúscula.
Se houver código nos enunciados ou respostas, use blocos markdown com \`\`\`linguagem.${
          data.source_text
            ? `\nTEXTO BASE OBRIGATÓRIO: todas as questões devem ser baseadas EXCLUSIVAMENTE no conteúdo do texto abaixo (use os fatos, exemplos e códigos dele).\n"""\n${data.source_text}\n"""`
            : ""
        }
JSON:
{
  "slug": "kebab-case-sem-acentos-unico",
  "topic": "${data.topic}",
  "language": "linguagem principal ou vazio",
  "subject": "assunto/subtema principal",
  "mode": "${data.mode}",
  "questions": [ ... ${data.count} itens ... ]
}`,
      },
    ]);

    const upperFirst = (s: string) => {
      const t = String(s ?? "").trim();
      return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
    };

    // Normaliza a correção: o índice manda, mas se o texto da resposta correta
    // apontar para outra opção, o texto vence (evita correção invertida).
    result.questions = (result.questions ?? []).map((q) => {
      if (q.kind === "escrita") return { ...q, question: upperFirst(q.question) };
      const options = (q.options ?? []).map((o) => String(o).replace(/^\s*[A-Da-d][).:-]\s*/, "").trim());
      let idx = Number(q.correct_index);
      const target = (q.correct_answer ?? "").replace(/^\s*[A-Da-d][).:-]\s*/, "").trim();
      if (target) {
        const exact = options.findIndex((o) => o.toLowerCase() === target.toLowerCase());
        const loose = exact >= 0 ? exact : options.findIndex((o) => o.toLowerCase().includes(target.toLowerCase()));
        if (loose >= 0) idx = loose;
      }
      if (!Number.isInteger(idx) || idx < 0 || idx >= options.length) idx = 0;
      return { ...q, question: upperFirst(q.question), options, correct_index: idx, correct_answer: options[idx] };
    });

    result.topic = upperFirst(result.topic);
    if (result.subject) result.subject = upperFirst(result.subject);




    await context.supabase.from("question_sets").upsert(
      {
        topic: upperFirst(result.topic),
        slug: result.slug,
        language: result.language ?? data.language ?? null,
        subject: upperFirst(result.subject ?? data.subject ?? "") || null,

        questions: result.questions as never,
        created_by: context.userId,
      },
      { onConflict: "slug" },
    );

    return result;
  });

const DiagnosisInput = z.object({
  topic: z.string().min(1),
  mode: z.enum(QUESTION_MODES),
  results: z.array(
    z.object({
      question: z.string(),
      concept: z.string().optional(),
      kind: z.string(),
      correct: z.boolean().optional(),
      user_answer: z.string().optional(),
      expected: z.string().optional(),
    }),
  ),
});

export interface PerformanceDiagnosis {
  score_percent: number;
  strengths: string[];
  weaknesses: string[];
  concepts_to_review: Array<{ concept: string; why: string }>;
  next_steps: Array<{ title: string; description: string }>;
  summary: string;
}

export const diagnosePerformance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => DiagnosisInput.parse(i))
  .handler(async ({ data }): Promise<PerformanceDiagnosis> => {
    const { callAIJson } = await import("./ai-gateway.server");
    return callAIJson<PerformanceDiagnosis>([
      { role: "system", content: "Você é um coach técnico. Analise o desempenho e retorne JSON conciso e acionável em pt-BR." },
      {
        role: "user",
        content: `Tema: ${data.topic}. Modo: ${data.mode}.
Respostas do usuário (JSON):
${JSON.stringify(data.results).slice(0, 12_000)}

Gere:
{
  "score_percent": número 0-100 (para questões escritas, avalie qualitativamente),
  "strengths": ["pontos fortes observados"],
  "weaknesses": ["pontos fracos concretos"],
  "concepts_to_review": [{"concept":"...","why":"..."}],
  "next_steps": [{"title":"...","description":"o que estudar/praticar a seguir"}],
  "summary": "2-3 frases de diagnóstico final"
}`,
      },
    ]);
  });

// ============= Relatório didático completo (chamadas dedicadas) =============
type ReportFields = NonNullable<AnalysisResult["report"]> & { refactor_why?: string };

async function buildReportFields(code: string): Promise<ReportFields> {
  const { callAIJson } = await import("./ai-gateway.server");
  return callAIJson<ReportFields>([
    {
      role: "system",
      content: `Você é um professor sênior de programação. Escreva em português do Brasil, de forma completa mas direta e fácil de entender, para quem quer aprender a partir deste bloco de código. Responda SOMENTE JSON válido com TODOS os campos preenchidos (nunca vazios):
{
 "title":"nome curto do que o código é",
 "module":"módulo de estudo (ex: Python & Lógica de Programação)",
 "category":"uma das: Conceito, Erro, Tema, Linguagem, Ferramenta, Framework, Snippet, Banco de Dados, Testes, Boas Práticas, Cheat Sheet, Glossário, Caso de Estudo, Processo, Carreira",
 "level":"Iniciante|Iniciante+|Intermediário|Avançado",
 "problem_solved":"qual problema o código resolve e qual a função deste bloco (2-4 frases)",
 "central_theme":"tema central e o que o código aborda/cobre (2-3 frases)",
 "tech_table":[{"name":"linguagem, versão, biblioteca, função nativa ou recurso usado","role":"função exata no código","prior_knowledge":"conhecimento prévio necessário para escrever isso"}],
 "backend_impact":"o que ele muda no sistema: backend e lógica de negócio (2-4 frases)",
 "frontend_db_impact":"Front: efeito nas telas. BD: efeito no banco de dados (diga explicitamente quando não houver)",
 "execution_requirements":"tudo que precisa estar pré-instalado: runtime e versão mínima, gerenciador de pacotes, bibliotecas com comando de instalação, variáveis de ambiente, serviços",
 "critique":"análise da eficácia: o que funciona, problemas de clean code (acoplamento, aninhamento, nomes, valores mágicos, duplicação, erros não tratados, performance)",
 "refactored_code":"versão COMPLETA reescrita seguindo clean code, pronta para produção (se já estiver ótimo, repita o código com pequenos ajustes)",
 "refactor_why":"explicação, item a item, de cada modificação feita e por que ela melhora o código",
 "study_path":[{"title":"tema de estudo","description":"o que estudar e por quê, 1-2 frases"}]
}
tech_table: liste TODAS as tecnologias/recursos relevantes (mínimo 4). study_path: 4-6 itens.`,
    },
    { role: "user", content: `CÓDIGO:\n\`\`\`\n${code.slice(0, 40_000)}\n\`\`\`` },
  ], { maxTokens: 12000 });
}

/** Comenta TODAS as linhas, em partes paralelas para não truncar. */
async function buildCommentedCode(code: string): Promise<string> {
  const { callAI } = await import("./ai-gateway.server");
  const lines = code.slice(0, 40_000).split("\n");
  const CHUNK = 60;
  const parts: string[][] = [];
  for (let i = 0; i < lines.length; i += CHUNK) parts.push(lines.slice(i, i + CHUNK));
  const out = await Promise.all(
    parts.slice(0, 12).map(async (part, idx) => {
      const raw = await callAI([
        {
          role: "system",
          content: `Você recebe um trecho de código (parte ${idx + 1} de ${parts.length}). Devolva EXATAMENTE as mesmas linhas, na mesma ordem e com a mesma indentação, sem remover nem adicionar código. Ao final de CADA linha com código, acrescente um comentário na sintaxe de comentário da linguagem explicando em português simples o que a linha significa e o que ela desempenha no bloco. Antes de cada grupo lógico, acrescente uma linha de comentário de título numerada em MAIÚSCULAS (ex: "# 1. ENTRADA DE DADOS: ..."). Linhas vazias permanecem vazias. Responda só o código, sem cercas \`\`\` e sem texto extra.`,
        },
        { role: "user", content: part.join("\n") },
      ], { maxTokens: 8000 });
      return raw.replace(/^```[\w-]*\s*\n?/, "").replace(/\n?```\s*$/, "");
    }),
  );
  const rest = parts.slice(12).flat();
  return [...out, ...(rest.length ? [rest.join("\n")] : [])].join("\n");
}
