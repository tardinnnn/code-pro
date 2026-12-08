import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Stethoscope } from "lucide-react";
import { gitDoctor, type ErrorDoctorResult } from "@/lib/ai.functions";
import { handleFeatureError } from "@/lib/upgrade-prompt";
import { proseArticle } from "@/lib/prose";
import CodeBlock from "@/components/CodeBlock";

export const Route = createFileRoute("/_authenticated/git-doctor")({
  component: GitDoctorPage,
  head: () => ({
    meta: [
      { title: "Git Doctor · Arsenal Tech" },
      { name: "description", content: "Diagnóstico de erros do Git em português, com comandos exatos para corrigir." },
    ],
  }),
});

function GitDoctorPage() {
  const [msg, setMsg] = useState("");
  const [out, setOut] = useState<ErrorDoctorResult | null>(null);
  const doctor = useMutation({
    mutationFn: () => gitDoctor({ data: { message: msg } }),
    onSuccess: (d) => { setOut(d); toast.success("Diagnóstico pronto (salvo no dicionário)"); },
    onError: (e) => handleFeatureError(e, "Falha"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Stethoscope className="h-7 w-7 text-primary" /> Git Doctor
        </h1>
        <p className="mt-2 text-muted-foreground">
          Cole a mensagem de erro do terminal (Git, npm, build, deploy). Traduzimos para português e damos os comandos exatos para resolver.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6 space-y-4">
        <textarea
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          rows={8}
          placeholder="fatal: refusing to merge unrelated histories"
          aria-label="Mensagem de erro do terminal"
          className="w-full rounded-lg border border-border bg-input px-3 py-2 font-mono text-xs"
        />
        <button
          onClick={() => doctor.mutate()}
          disabled={!msg || doctor.isPending}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
        >
          {doctor.isPending ? "Diagnosticando..." : "Diagnosticar erro"}
        </button>
      </div>

      {out && (
        <article className="overflow-hidden rounded-xl border border-border bg-card">
          <header className="border-b border-border bg-secondary/30 px-6 py-5">
            <h2 className="text-2xl font-bold tracking-tight">{out.title}</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{out.what_happened}</p>
          </header>
          <div className={`${proseArticle} px-6 py-6`}>
            <h2>Passo a passo</h2>
            <ol>
              {out.step_by_step.map((s, i) => (
                <li key={i}>
                  {s.step}
                  {s.command && <CodeBlock code={s.command} language="bash" showLineNumbers={false} />}
                </li>
              ))}
            </ol>
          </div>
        </article>
      )}

    </div>
  );
}
