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
    limits: { analysis: 20, questions: 15, research: 15, git_doctor: 15, quiz: 15 },
    upload: { maxMb: 5, maxFiles: 40 },
    github: false,
    repos: false,
    aiRequests: 80,
    maxSnippetChars: 30000,
    highlights: ["Dicionário global completo", "Raio-X de código", "Biblioteca de questões"],
  },
  pro: {
    id: "pro",
    name: "Pro",
    tagline: "Para quem estuda todos os dias",
    monthly: 29,
    yearly: 290,
    limits: { analysis: 400, questions: 300, research: 300, git_doctor: 300, quiz: 300 },
    upload: { maxMb: 50, maxFiles: 400 },
    github: true,
    repos: 30,
    aiRequests: 1600,
    maxSnippetChars: 200000,
    highlights: ["Publicar direto no GitHub", "1.600 requisições de IA/mês", "Uploads de até 50 MB"],
  },
  premium: {
    id: "premium",
    name: "Premium",
    tagline: "Sem freio para uso intenso",
    monthly: 79,
    yearly: 790,
    limits: { analysis: null, questions: null, research: null, git_doctor: null, quiz: null },
    upload: { maxMb: 200, maxFiles: 1500 },
    github: true,
    repos: null,
    aiRequests: null,
    maxSnippetChars: 1000000,
    highlights: ["Tudo ilimitado", "Uploads de até 200 MB", "Repositórios ilimitados"],
  },
};


export const PLAN_ORDER: PlanId[] = ["free", "pro", "premium"];

export function formatBRL(value: number) {
  return value.toLocaleString("pt-BR", { style: "currency", currency: "BRL", minimumFractionDigits: 0 });
}
