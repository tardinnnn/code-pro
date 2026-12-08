import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/hooks/use-session";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import {
  Library, Loader2, CheckCircle2, XCircle, Search, ArrowLeft, ArrowRight, Sparkles,
  ListChecks, Briefcase, PenLine, Shuffle, RotateCcw, Trophy,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicHeader } from "@/components/PublicHeader";
import {
  generateQuestionSet, diagnosePerformance,
  type QuestionSetResult, type QuestionItem, type QuestionMode, type PerformanceDiagnosis,
} from "@/lib/ai.functions";
import CodeBlock, { markdownCodeComponents } from "@/components/CodeBlock";
import CodeEditor from "@/components/CodeEditor";
import { handleFeatureError } from "@/lib/upgrade-prompt";
import { ensurePersonalSession } from "@/lib/personal-session";
import { proseCompact } from "@/lib/prose";
import { capitalizeFirst } from "@/lib/utils";


const MONACO_LANGS: Record<string, string> = {
  js: "javascript", javascript: "javascript", node: "javascript", "node.js": "javascript",
  ts: "typescript", typescript: "typescript", react: "typescript", tsx: "typescript", jsx: "javascript",
  py: "python", python: "python", java: "java", "c#": "csharp", csharp: "csharp",
  c: "c", "c++": "cpp", cpp: "cpp", go: "go", golang: "go", rust: "rust",
  php: "php", ruby: "ruby", sql: "sql", html: "html", css: "css",
  bash: "shell", shell: "shell", sh: "shell", kotlin: "kotlin", swift: "swift",
};

function monacoLang(l?: string): string {
  const key = (l ?? "").toLowerCase().trim();
  return MONACO_LANGS[key] ?? (key ? "plaintext" : "javascript");
}

function extFor(lang: string): string {
  const map: Record<string, string> = {
    javascript: "js", typescript: "ts", python: "py", java: "java", csharp: "cs",
    cpp: "cpp", c: "c", go: "go", rust: "rs", php: "php", ruby: "rb",
    sql: "sql", html: "html", css: "css", shell: "sh", kotlin: "kt", swift: "swift",
  };
  return map[lang] ?? "txt";
}


export const Route = createFileRoute("/questoes")({
  ssr: false,
  component: QuestoesPage,
  head: () => ({
    meta: [
      { title: "Biblioteca de Questões · Arsenal Tech" },
      { name: "description", content: "Banco coletivo e público de questões de programação, separadas por linguagem, tema e assunto." },
      { property: "og:title", content: "Biblioteca de Questões · Arsenal Tech" },
      { property: "og:description", content: "Banco coletivo de questões de programação, aberto a todos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});


type Row = {
  id: string;
  slug: string;
  topic: string;
  language: string | null;
  subject: string | null;
  questions: QuestionItem[];
  created_at: string;
};

const MODES: Array<{ id: QuestionMode; label: string; hint: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: "multipla_escolha", label: "Múltipla escolha", hint: "Fixação de conceitos", icon: ListChecks },
  { id: "dia_a_dia", label: "Dia a dia", hint: "Problemas reais do desenvolvedor", icon: Briefcase },
  { id: "escrita", label: "Escrita", hint: "Você escreve a solução", icon: PenLine },
  { id: "mista", label: "Misturado", hint: "Um pouco de tudo", icon: Shuffle },
];

const COUNTS = [5, 10, 15] as const;

function QuestoesPage() {
  const qc = useQueryClient();
  const { isAuthenticated } = useSession();

  const [topic, setTopic] = useState("");
  const [language, setLanguage] = useState("");
  const [subject, setSubject] = useState("");
  const [sourceText, setSourceText] = useState("");
  const [mode, setMode] = useState<QuestionMode | null>(null);
  const [count, setCount] = useState<(typeof COUNTS)[number]>(10);
  const [filterLang, setFilterLang] = useState<string>("");
  const [q, setQ] = useState("");
  const [active, setActive] = useState<QuestionSetResult | null>(null);

  const list = useQuery({
    queryKey: ["question-sets"],
    queryFn: async () => {
      const { data } = await supabase
        .from("question_sets")
        .select("id,slug,topic,language,subject,questions,created_at")
        .order("language", { ascending: true })
        .order("subject", { ascending: true })
        .order("topic", { ascending: true });
      return (data ?? []) as Row[];
    },
  });

  // Modo pessoal: garante a sessão do serviço para liberar a geração de
  // conjuntos sem tela de login (a página é pública, as rotas de app são _authenticated).
  const [sessionFailed, setSessionFailed] = useState(false);
  useEffect(() => {
    ensurePersonalSession().catch(() => setSessionFailed(true));
  }, []);

  function openSet(s: QuestionSetResult) {
    setActive(s);
    try {
      const u = new URL(window.location.href);
      u.searchParams.set("conjunto", s.slug);
      window.history.replaceState(null, "", u);
    } catch {}
  }

  function closeSet() {
    setActive(null);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("conjunto");
      window.history.replaceState(null, "", u);
    } catch {}
  }

  // Link compartilhável: /questoes?conjunto=<slug> reabre o conjunto.
  useEffect(() => {
    if (active || !list.data) return;
    const slug = new URLSearchParams(window.location.search).get("conjunto");
    if (!slug) return;
    const row = list.data.find((r) => r.slug === slug);
    if (row) {
      setActive({ slug: row.slug, topic: row.topic, language: row.language ?? undefined, subject: row.subject ?? undefined, mode: "mista", questions: row.questions });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.data]);

  const gen = useMutation({
    mutationFn: () => {
      if (!mode) throw new Error("Escolha o tipo de questão");
      return generateQuestionSet({ data: { topic, language: language || undefined, subject: subject || undefined, source_text: sourceText.trim() || undefined, mode, count } });
    },
    onSuccess: (r) => {
      toast.success(`${r.questions.length} questões geradas`);
      openSet(r);
      qc.invalidateQueries({ queryKey: ["question-sets"] });
    },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  const languages = useMemo(() => {
    const s = new Set<string>();
    for (const r of list.data ?? []) if (r.language) s.add(r.language);
    return Array.from(s).sort();
  }, [list.data]);

  const grouped = useMemo(() => {
    const filtered = (list.data ?? []).filter((r) => {
      if (filterLang && (r.language ?? "").toLowerCase() !== filterLang.toLowerCase()) return false;
      if (q) {
        const hay = `${r.topic} ${r.subject ?? ""} ${r.language ?? ""}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
    const map = new Map<string, Row[]>();
    for (const r of filtered) {
      const key = r.language || "Geral";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(r);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [list.data, filterLang, q]);

  if (active) {
    return (
      <Shell isAuthenticated={isAuthenticated}>
        <QuizRunner set={active} onExit={closeSet} />
      </Shell>
    );
  }

  return (
    <Shell isAuthenticated={isAuthenticated}>
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Library className="h-7 w-7 text-primary" /> Biblioteca de Questões
        </h1>
        <p className="mt-2 text-muted-foreground">
          Espaço global: todos os conjuntos gerados ficam disponíveis aqui para qualquer pessoa estudar. Sem cadastro
          neste endereço — gerar um conjunto publica ele nesta biblioteca coletiva.
        </p>
        {sessionFailed && !isAuthenticated && (
          <p className="mt-2 text-sm text-warning">
            Não foi possível iniciar a sessão pessoal do serviço agora — responder continua liberado; gerar conjuntos
            pode falhar. Recarregue a página para tentar de novo.
          </p>
        )}
      </div>


      {isAuthenticated && (
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-semibold">Gerar novo conjunto</h2>


        <div className="grid gap-3 md:grid-cols-3">
          <input value={topic} onChange={(e) => setTopic(capitalizeFirst(e.target.value))} placeholder="Tema (ex: useEffect, Promises)" aria-label="Tema do conjunto" className="rounded-lg border border-border bg-input px-3 py-2 text-sm" />
          <input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Linguagem (opcional)" aria-label="Linguagem (opcional)" className="rounded-lg border border-border bg-input px-3 py-2 text-sm" />
          <input value={subject} onChange={(e) => setSubject(capitalizeFirst(e.target.value))} placeholder="Assunto (opcional)" aria-label="Assunto (opcional)" className="rounded-lg border border-border bg-input px-3 py-2 text-sm" />

        </div>

        <div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            Texto base (opcional) — as questões serão geradas a partir dele
          </p>
          <textarea
            value={sourceText}
            onChange={(e) => setSourceText(e.target.value)}
            rows={8}
            placeholder="Cole aqui o texto, artigo, documentação ou código que servirá de base para as questões (sem limite de caracteres)."
            aria-label="Texto base para gerar as questões (opcional)"
            className="w-full resize-y rounded-lg border border-border bg-input px-3 py-2 text-sm leading-relaxed"
          />
          {sourceText.trim() && (
            <p className="mt-1 text-xs text-muted-foreground">{sourceText.length.toLocaleString("pt-BR")} caracteres</p>
          )}
        </div>


        <div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">
            Tipo de questão <span className="text-destructive">*obrigatório</span>
          </p>
          <div className="grid gap-2 md:grid-cols-4">
            {MODES.map((m) => {
              const Icon = m.icon;
              const on = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className={`text-left rounded-lg border px-3 py-3 transition ${on ? "border-primary bg-primary/10 ring-2 ring-primary/40" : "border-border hover:bg-secondary"}`}
                >
                  <div className="flex items-center gap-2 mb-1"><Icon className="h-4 w-4 text-primary" /><span className="font-medium text-sm">{m.label}</span></div>
                  <p className="text-xs text-muted-foreground">{m.hint}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-mono uppercase tracking-wide text-muted-foreground">Quantidade</p>
          <div className="flex gap-2">
            {COUNTS.map((n) => (
              <button key={n} onClick={() => setCount(n)}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${count === n ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}>
                {n} questões
              </button>
            ))}
          </div>
        </div>

        <button onClick={() => gen.mutate()} disabled={!topic || !mode || gen.isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {gen.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Gerando {count} questões...</> : <><Sparkles className="h-4 w-4" /> Iniciar sessão</>}
        </button>
      </div>
      )}


      <div className="flex flex-wrap items-center gap-2">
        <button onClick={() => setFilterLang("")} className={`rounded-full px-3 py-1.5 text-xs font-medium ${filterLang === "" ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}>Todas linguagens</button>
        {languages.map((l) => (
          <button key={l} onClick={() => setFilterLang(l)} className={`rounded-full px-3 py-1.5 text-xs font-medium font-mono ${filterLang === l ? "bg-primary text-primary-foreground" : "border border-border hover:bg-secondary"}`}>{l}</button>
        ))}
        <div className="ml-auto relative">
          <Search className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar tema..." aria-label="Buscar conjunto por tema" className="rounded-lg border border-border bg-input pl-8 pr-3 py-2 text-sm w-64" />
        </div>
      </div>

      {list.isLoading ? (
        <div className="text-center py-16 text-muted-foreground">Carregando biblioteca...</div>
      ) : grouped.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">Nenhum conjunto ainda. Gere o primeiro acima.</div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([lang, rows]) => (
            <div key={lang}>
              <h3 className="mb-2 text-sm font-mono uppercase tracking-wide text-muted-foreground">{lang} · {rows.length} conjunto{rows.length > 1 ? "s" : ""}</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {rows.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => openSet({ slug: r.slug, topic: r.topic, language: r.language ?? undefined, subject: r.subject ?? undefined, mode: "mista", questions: r.questions })}
                    className="text-left rounded-xl border border-border bg-card p-4 hover:border-primary/50 transition"
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="font-semibold">
                        {capitalizeFirst(r.topic)}
                        {r.subject && r.topic.toLowerCase().startsWith("estudo")
                          ? ` · ${capitalizeFirst(r.subject.split(",")[0].trim())}`
                          : ""}
                      </h4>
                      <span className="text-xs text-muted-foreground">{r.questions.length} questões</span>
                    </div>
                    {r.subject && <p className="mt-1 text-xs text-muted-foreground">{capitalizeFirst(r.subject)}</p>}

                    <p className="mt-2 text-xs text-primary">Iniciar →</p>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      </div>
    </Shell>
  );
}

function Shell({ isAuthenticated, children }: { isAuthenticated: boolean; children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <PublicHeader />
      <main className="max-w-6xl mx-auto px-6 py-8">{children}</main>
    </div>
  );
}


// ============= Runner =============

type Answer = { correct?: boolean; user_answer?: string; picked_index?: number };

function QuizRunner({ set, onExit }: { set: QuestionSetResult; onExit: () => void }) {
  const storageKey = `arsenal:quiz:${set.slug}`;
  const [saved] = useState<{ idx?: number; answers?: Record<number, Answer>; revealed?: Record<number, boolean> } | null>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [idx, setIdx] = useState(saved?.idx ?? 0);
  const [answers, setAnswers] = useState<Record<number, Answer>>(saved?.answers ?? {});
  const [revealed, setRevealed] = useState<Record<number, boolean>>(saved?.revealed ?? {});
  const [done, setDone] = useState(false);
  const [diagnosis, setDiagnosis] = useState<PerformanceDiagnosis | null>(null);

  // Progresso salvo neste navegador: refresh ou voltar depois retoma daqui.
  useEffect(() => {
    try {
      if (done) localStorage.removeItem(storageKey);
      else localStorage.setItem(storageKey, JSON.stringify({ idx, answers, revealed }));
    } catch {}
  }, [idx, answers, revealed, done, storageKey]);

  const total = set.questions.length;
  const q = set.questions[idx];
  const ans = answers[idx];
  const isRevealed = !!revealed[idx];

  const diag = useMutation({
    mutationFn: () =>
      diagnosePerformance({
        data: {
          topic: set.topic,
          mode: set.mode,
          results: set.questions.map((qq, i) => {
            const a = answers[i] ?? {};
            const base = { question: qq.question, concept: qq.concept, kind: qq.kind };
            if (qq.kind === "escrita") {
              return { ...base, user_answer: a.user_answer ?? "", expected: qq.expected_answer };
            }
            return { ...base, correct: a.correct, user_answer: qq.options[a.picked_index ?? -1] ?? "", expected: qq.options[qq.correct_index] };
          }),
        },
      }),
    onSuccess: (d) => setDiagnosis(d),
    onError: (e) => handleFeatureError(e, "Falha no diagnóstico"),
  });

  function pick(i: number) {
    if (q.kind === "escrita") return;
    if (isRevealed) return;
    const correct = i === q.correct_index;
    setAnswers((s) => ({ ...s, [idx]: { picked_index: i, correct } }));
    setRevealed((s) => ({ ...s, [idx]: true }));
  }

  function submitWritten(text: string) {
    if (q.kind !== "escrita") return;
    setAnswers((s) => ({ ...s, [idx]: { user_answer: text } }));
    setRevealed((s) => ({ ...s, [idx]: true }));
  }

  function finish() {
    setDone(true);
    diag.mutate();
  }

  if (done) {
    const objective = set.questions.filter((x) => x.kind !== "escrita");
    const correct = objective.filter((_, i) => {
      const realIdx = set.questions.indexOf(objective[i]);
      return answers[realIdx]?.correct;
    }).length;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <button onClick={onExit} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Voltar à biblioteca
        </button>

        <div className="rounded-xl surface-glow border border-border p-6">
          <div className="flex items-center gap-3 mb-2">
            <Trophy className="h-6 w-6 text-primary" />
            <h2 className="text-2xl font-bold">Diagnóstico de desempenho</h2>
          </div>
          <p className="text-sm text-muted-foreground">Tema: {capitalizeFirst(set.topic)}{set.language ? ` · ${set.language}` : ""}</p>
          {objective.length > 0 && (
            <p className="mt-3 text-sm">Objetivas: <strong>{correct}/{objective.length}</strong> acertos</p>
          )}
        </div>

        {diag.isPending || !diagnosis ? (
          <div className="rounded-xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
            <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-primary" />
            Gerando diagnóstico personalizado...
          </div>
        ) : (
          <Diagnosis d={diagnosis} />
        )}

        <div className="flex gap-2">
          <button onClick={onExit} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-secondary">Fechar</button>
          <button
            onClick={() => { setAnswers({}); setRevealed({}); setIdx(0); setDone(false); setDiagnosis(null); }}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            <RotateCcw className="h-4 w-4" /> Refazer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <button onClick={onExit} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Sair
        </button>
        <span className="font-mono text-xs text-muted-foreground">
          {capitalizeFirst(set.topic)} {set.language ? `· ${set.language}` : ""}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          <div className="h-full bg-primary transition-all" style={{ width: `${((idx + 1) / total) * 100}%` }} />
        </div>
        <span className="font-mono text-xs text-muted-foreground">{idx + 1}/{total}</span>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center gap-2 text-xs">
          <span className="rounded bg-secondary px-2 py-0.5 font-mono">{q.difficulty}</span>
          <span className="rounded bg-primary/10 text-primary px-2 py-0.5 font-mono">{kindLabel(q.kind)}</span>
          {q.concept && <span className="text-muted-foreground">· {q.concept}</span>}
        </div>

        <div className={proseCompact}>
          <ReactMarkdown components={markdownCodeComponents as never}>{q.question}</ReactMarkdown>
        </div>

        {q.kind === "escrita" ? (
          <WrittenAnswer
            key={idx}
            initial={ans?.user_answer ?? ""}
            revealed={isRevealed}
            onSubmit={submitWritten}
            format={(q as Extract<QuestionItem, { kind: "escrita" }>).answer_format ?? "texto"}
            codeLanguage={(q as Extract<QuestionItem, { kind: "escrita" }>).code_language ?? set.language}
            expected={(q as Extract<QuestionItem, { kind: "escrita" }>).expected_answer}
            rubric={(q as Extract<QuestionItem, { kind: "escrita" }>).rubric}
            explanation={q.explanation}
          />
        ) : (
          <div className="space-y-2">
            {q.options.map((o, i) => {
              const picked = ans?.picked_index === i;
              const showCorrect = isRevealed && i === q.correct_index;
              const showWrong = isRevealed && picked && i !== q.correct_index;
              return (
                <button
                  key={i}
                  onClick={() => pick(i)}
                  disabled={isRevealed}
                  className={`w-full text-left rounded-lg border px-4 py-2.5 text-sm transition
                    ${showCorrect ? "border-success bg-success/10" : showWrong ? "border-destructive bg-destructive/10" : picked ? "border-primary" : "border-border hover:bg-secondary"}`}
                >
                  <span className="flex items-start gap-2">
                    {showCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    ) : showWrong ? (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                    ) : (
                      <span className="mt-0.5 font-mono text-xs text-muted-foreground">{String.fromCharCode(65 + i)}.</span>
                    )}
                    <span className="flex-1">{o}</span>
                    {showCorrect && (
                      <span className="shrink-0 rounded bg-success/15 px-2 py-0.5 font-mono text-[10px] uppercase text-success">
                        {picked ? "sua resposta · correta" : "resposta correta"}
                      </span>
                    )}
                    {showWrong && (
                      <span className="shrink-0 rounded bg-destructive/15 px-2 py-0.5 font-mono text-[10px] uppercase text-destructive">
                        sua resposta
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
            {isRevealed && (
              <div className="space-y-2 pt-1">
                <div
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    ans?.correct ? "border-success/40 bg-success/10 text-success" : "border-destructive/40 bg-destructive/10 text-destructive"
                  }`}
                >
                  {ans?.correct ? "Você acertou." : `Você errou. A resposta correta é a letra ${String.fromCharCode(65 + q.correct_index)}: ${q.options[q.correct_index]}`}
                </div>
                <div className="rounded-lg border border-border bg-input/40 p-3 text-sm">
                  <p className="font-mono text-[10px] uppercase text-muted-foreground mb-1">Por que</p>
                  <div className={proseCompact}>
                    <ReactMarkdown components={markdownCodeComponents as never}>{q.explanation}</ReactMarkdown>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

      </div>

      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => setIdx((i) => Math.max(0, i - 1))}
          disabled={idx === 0}
          className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm disabled:opacity-40 hover:bg-secondary"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar
        </button>

        {idx === total - 1 ? (
          <button
            onClick={finish}
            disabled={!isRevealed}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40"
          >
            Finalizar <Trophy className="h-4 w-4" />
          </button>
        ) : (
          <button
            onClick={() => setIdx((i) => Math.min(total - 1, i + 1))}
            disabled={!isRevealed}
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-40"
          >
            Próxima <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function WrittenAnswer({ initial, revealed, onSubmit, expected, rubric, explanation, format = "texto", codeLanguage }: {
  initial: string; revealed: boolean; onSubmit: (t: string) => void; expected: string; rubric: string[]; explanation: string;
  format?: "codigo" | "texto"; codeLanguage?: string;
}) {
  const [text, setText] = useState(initial);
  const isCode = format === "codigo";
  const lang = monacoLang(codeLanguage);
  return (
    <div className="space-y-3">
      {isCode ? (
        <div className="overflow-hidden rounded-lg border border-[#191a21] bg-[#282a36]">
          <div className="flex items-center justify-between border-b border-[#191a21] bg-[#21222c] px-3 py-1.5">
            <div className="flex items-center gap-2">
              <div className="flex gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5555]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#f1fa8c]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#50fa7b]" />
              </div>
              <span className="ml-2 font-mono text-[11px] text-[#6272a4]">sua-solucao.{extFor(lang)}</span>
            </div>
            <span className="font-mono text-[10px] text-[#6272a4]">{lang}</span>
          </div>
          <CodeEditor value={text} onChange={revealed ? () => {} : setText} language={lang} height="280px" />
        </div>
      ) : (
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          disabled={revealed}
          placeholder="Escreva sua solução aqui..."
          className="w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-sm"
        />
      )}
      {!revealed ? (
        <button onClick={() => onSubmit(text)} disabled={!text.trim()}
          className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {isCode ? "Enviar código" : "Enviar resposta"}
        </button>
      ) : (
        <div className="space-y-3">
          {isCode && text.trim() && (
            <div>
              <p className="mb-1 font-mono text-[10px] uppercase text-muted-foreground">Seu código</p>
              <CodeBlock code={text} language={lang} filename={`sua-solucao.${extFor(lang)}`} />
            </div>
          )}


          <div className="rounded-lg border border-border bg-input/40 p-3">
            <p className="font-mono text-[10px] uppercase text-muted-foreground mb-1">Resposta modelo</p>
            <div className={proseCompact}>
              <ReactMarkdown components={markdownCodeComponents as never}>{expected}</ReactMarkdown>
            </div>
          </div>
          {rubric?.length > 0 && (
            <div className="rounded-lg border border-border bg-input/40 p-3">
              <p className="font-mono text-[10px] uppercase text-muted-foreground mb-1">Critérios de avaliação</p>
              <ul className="text-sm space-y-1 list-disc pl-5">
                {rubric.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}
          {explanation && (
            <div className="rounded-lg border border-border bg-input/40 p-3">
              <p className="font-mono text-[10px] uppercase text-muted-foreground mb-1">Explicação</p>
              <div className={proseCompact}>
                <ReactMarkdown components={markdownCodeComponents as never}>{explanation}</ReactMarkdown>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Diagnosis({ d }: { d: PerformanceDiagnosis }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Resumo</h3>
          <span className="font-mono text-2xl font-bold text-primary">{d.score_percent}%</span>
        </div>
        <p className="text-sm text-muted-foreground">{d.summary}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-success/30 bg-success/5 p-5">
          <h4 className="font-semibold text-success mb-2">Pontos fortes</h4>
          <ul className="space-y-1 text-sm list-disc pl-5">
            {d.strengths.length ? d.strengths.map((s, i) => <li key={i}>{s}</li>) : <li className="text-muted-foreground">—</li>}
          </ul>
        </div>
        <div className="rounded-xl border border-warning/30 bg-warning/5 p-5">
          <h4 className="font-semibold text-warning mb-2">Pontos a melhorar</h4>
          <ul className="space-y-1 text-sm list-disc pl-5">
            {d.weaknesses.length ? d.weaknesses.map((s, i) => <li key={i}>{s}</li>) : <li className="text-muted-foreground">—</li>}
          </ul>
        </div>
      </div>

      {d.concepts_to_review.length > 0 && (
        <div className="rounded-xl border border-border bg-card p-5">
          <h4 className="font-semibold mb-2">Conceitos para revisar</h4>
          <ul className="space-y-2 text-sm">
            {d.concepts_to_review.map((c, i) => (
              <li key={i}><strong>{c.concept}</strong> — <span className="text-muted-foreground">{c.why}</span></li>
            ))}
          </ul>
        </div>
      )}

      {d.next_steps.length > 0 && (
        <div className="rounded-xl border border-primary/30 bg-primary/5 p-5">
          <h4 className="font-semibold text-primary mb-2">Próximos passos</h4>
          <ul className="space-y-2 text-sm">
            {d.next_steps.map((n, i) => (
              <li key={i}><strong>{n.title}</strong> — <span className="text-muted-foreground">{n.description}</span></li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function kindLabel(k: QuestionItem["kind"]) {
  return k === "multipla_escolha" ? "múltipla escolha" : k === "dia_a_dia" ? "dia a dia" : "escrita";
}
