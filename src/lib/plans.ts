// Client-safe plan catalog (espelha public.plan_limit no banco).

export type PlanId = "free" | "pro" | "premium";
export type Feature = "analysis" | "questions" | "research" | "git_doctor" | "quiz";

export const FEATURE_LABEL: Record<Feature, string> = {
  analysis: "Análises de código",
  questions: "Conjuntos de questões",
  research: "Pesquisas (estudos)",
  git_doctor: "Git Doctor",
  quiz: "Estudos dirigidos",
};

export interface PlanDef {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number;
  yearly: number;
  limits: Record<Feature, number | null>;
  upload: { maxMb: number; maxFiles: number };
  github: boolean;
  /** Repositórios que podem ser criados/publicados por mês. false = indisponível, null = ilimitado. */
  repos: number | null | false;
  /** Teto total de requisições de IA por mês (soma das cotas). null = ilimitado. */
  aiRequests: number | null;
  /** Tamanho máximo de código colado (caracteres) por análise. */
  maxSnippetChars: number;
  highlights: string[];
}

export const PLANS: Record<PlanId, PlanDef> = {
  free: {
    id: "free",
    name: "Free",
    tagline: "Para experimentar o Arsenal",
    monthly: 0,
    yearly: 0,
    limits: { analysis: 15, questions: 10, research: 10, git_doctor: 10, quiz: 10 },
    upload: { maxMb: 5, maxFiles: 40 },
    github: false,
    repos: false,
    aiRequests: 55,
    maxSnippetChars: 30000,
    highlights: ["Dicionário global completo", "Raio-X de código", "Biblioteca de questões"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Para quem estuda todos os dias",
    monthly: 29,
    yearly: 290,
    limits: { analysis: 150, questions: 100, research: 100, git_doctor: null, quiz: 100 },
    upload: { maxMb: 25, maxFiles: 200 },
    github: true,
    repos: null,
    aiRequests: 450,
    maxSnippetChars: 120000,
    highlights: ["Publicar direto no GitHub", "Git Doctor ilimitado", "Uploads maiores"],
  },
  premium: {
    id: "premium",
    name: "Premium",
    tagline: "Sem freio para uso intenso",
    monthly: 79,
    yearly: 790,
    limits: { analysis: null, questions: null, research: null, git_doctor: null, quiz: null },
    upload: { maxMb: 100, maxFiles: 500 },
    github: true,
    repos: null,
    aiRequests: null,
    maxSnippetChars: 400000,
    highlights: ["Tudo ilimitado", "Uploads de até 100 MB", "Prioridade em novos recursos"],
  },
};

export const PLAN_ORDER: PlanId[] = ["free", "pro", "premium"];

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 });
}
