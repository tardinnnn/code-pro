import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState, lazy, Suspense } from "react";
import { toast } from "sonner";
import { GraduationCap, Loader2, CheckCircle2, XCircle, Play } from "lucide-react";
import { generateQuiz, type QuizResult } from "@/lib/ai.functions";
import { handleFeatureError } from "@/lib/upgrade-prompt";
import { StudyTools } from "@/components/StudyTools";

const CodeEditor = lazy(() => import("@/components/CodeEditor"));

export const Route = createFileRoute("/_authenticated/aprender")({
  component: Aprender,
  head: () => ({ meta: [{ title: "Aprender · Arsenal Tech" }, { name: "description", content: "Estudo dirigido: fixação, cenários reais e desafios em editor tipo VS Code." }] }),
});

function Aprender() {
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("");
  const [mode, setMode] = useState<"code" | "topic">("code");
  const [quiz, setQuiz] = useState<QuizResult | null>(null);
  const [seed, setSeed] = useState<{ text: string; n: number }>();

  const gen = useMutation({
    mutationFn: () => { setSeed((p) => ({ text: code, n: (p?.n ?? 0) + 1 })); return generateQuiz({ data: { code, language: language || undefined, mode } }); },
    onSuccess: (r) => { setQuiz(r); toast.success("Estudo dirigido pronto!"); },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2"><GraduationCap className="h-7 w-7 text-primary" /> Central de Aprendizado</h1>
        <p className="mt-2 text-muted-foreground">Cole um bloco de código e receba: quiz de fixação, cenário real e desafios práticos em editor tipo VS Code.</p>
      </div>

      <div className="rounded-xl border border-border bg-card p-4 space-y-3">
        <div className="inline-flex rounded-lg border border-border p-1">
          {(["code", "topic"] as const).map((m) => (
            <button key={m} onClick={() => setMode(m)} className={`rounded-md px-4 py-1.5 text-sm font-semibold ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
              {m === "code" ? "Bloco de código" : "Tema / conceito"}
            </button>
          ))}
        </div>
        <input value={language} onChange={(e) => setLanguage(e.target.value)} placeholder="Linguagem (opcional — a IA detecta)" aria-label="Linguagem (opcional)" className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm" />
        <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={mode === "code" ? 10 : 3} placeholder={mode === "code" ? "Cole aqui o bloco de código para estudar..." : "Escreva o tema ou conceito (ex.: closures em JavaScript, JOIN no SQL, useEffect no React)..."} aria-label={mode === "code" ? "Bloco de código para estudar" : "Tema ou conceito para estudar"} className={`w-full rounded-lg border border-border bg-input px-4 py-3 ${mode === "code" ? "font-mono text-xs" : "text-sm"}`} />
        <button onClick={() => gen.mutate()} disabled={!code || gen.isPending} className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
          {gen.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Gerando estudo...</> : "Gerar estudo dirigido"}
        </button>
      </div>

      {quiz && <QuizView q={quiz} />}

      <StudyTools seed={seed} />
    </div>
  );
}

function QuizView({ q }: { q: QuizResult }) {
  return (
    <div className="space-y-6">
      <Level title="Nível 1 · Fixação" questions={q.easy} tone="success" />
      <Level title="Nível 2 · Cenário real" questions={q.real_world} tone="warning" />
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="font-semibold text-lg mb-4">Nível 3 · Desafios práticos</h3>
        <div className="space-y-6">
          {q.challenges.map((c, i) => <Challenge key={i} c={c} />)}
        </div>
      </div>
    </div>
  );
}

function Level({ title, questions, tone }: { title: string; questions: QuizResult["easy"]; tone: "success" | "warning" }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="font-semibold text-lg mb-4">{title}</h3>
      <div className="space-y-6">
        {questions.map((q, i) => <Question key={i} q={q} tone={tone} idx={i + 1} />)}
      </div>
    </div>
  );
}

function Question({ q, tone, idx }: { q: QuizResult["easy"][0]; tone: "success" | "warning"; idx: number }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div>
      <p className="font-medium mb-3"><span className="text-muted-foreground mr-2">{idx}.</span>{q.question}</p>
      <div className="space-y-2">
        {q.options.map((o, i) => {
          const isCorrect = picked !== null && i === q.correct_index;
          const isWrong = picked === i && i !== q.correct_index;
          return (
            <button key={i} onClick={() => setPicked(i)} disabled={picked !== null}
              className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${isCorrect ? "border-success bg-success/10" : isWrong ? "border-destructive bg-destructive/10" : "border-border hover:border-primary/50"}`}>
              <span className="font-mono text-xs text-muted-foreground">{String.fromCharCode(65 + i)}</span>
              <span className="flex-1">{o}</span>
              {isCorrect && <CheckCircle2 className="h-4 w-4 text-success" />}
              {isWrong && <XCircle className="h-4 w-4 text-destructive" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <p className={`mt-2 text-sm ${tone === "success" ? "text-success" : "text-warning"}`}>💡 {q.explanation}</p>
      )}
    </div>
  );
}

function Challenge({ c }: { c: QuizResult["challenges"][0] }) {
  const [code, setCode] = useState(c.starter_code);
  const [output, setOutput] = useState<string>("");

  function run() {
    setOutput("");
    try {
      const logs: string[] = [];
      const originalLog = console.log;
      console.log = (...args) => logs.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" "));
      try {
        const fn = new Function(code);
        const r = fn();
        if (r !== undefined) logs.push("→ " + String(r));
      } finally { console.log = originalLog; }
      setOutput(logs.join("\n") || "(sem saída)");
    } catch (e) {
      setOutput("❌ " + (e instanceof Error ? e.message : String(e)));
    }
  }

  return (
    <div className="rounded-lg border border-border bg-input p-4 space-y-3">
      <div>
        <h4 className="font-semibold">{c.title}</h4>
        <p className="mt-1 text-sm text-muted-foreground">{c.instructions}</p>
        <p className="mt-1 text-xs text-primary">Comportamento esperado: {c.expected_behavior}</p>
      </div>
      <Suspense fallback={<div className="h-64 rounded bg-background grid place-items-center text-muted-foreground text-sm">Carregando editor...</div>}>
        <CodeEditor value={code} onChange={setCode} height="260px" />
      </Suspense>
      <div className="flex items-center gap-2">
        <button onClick={run} className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90">
          <Play className="h-3 w-3" /> Rodar (JS sandbox)
        </button>
        <span className="text-[10px] text-muted-foreground">Executa JavaScript localmente no navegador</span>
      </div>
      {output && <pre className="rounded bg-background p-3 text-xs font-mono whitespace-pre-wrap max-h-48 overflow-auto">{output}</pre>}
    </div>
  );
}
