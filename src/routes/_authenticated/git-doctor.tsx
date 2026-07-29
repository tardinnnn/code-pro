import { createFileRoute } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Stethoscope } from "lucide-react";
import { gitDoctor, type ErrorDoctorResult } from "@/lib/ai.functions";
import { handleFeatureError } from "@/lib/upgrade-prompt";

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
        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <h2 className="text-xl font-semibold">{out.title}</h2>
          <p className="text-muted-foreground">{out.what_happened}</p>
          <div>
            <h3 className="font-semibold mb-3">Passo a passo</h3>
            <ol className="space-y-3">
              {out.step_by_step.map((s, i) => (
                <li key={i} className="border-l-2 border-primary/50 pl-3">
                  <p className="text-sm">
                    <span className="text-muted-foreground mr-2">{i + 1}.</span>{s.step}
                  </p>
                  {s.command && (
                    <pre className="mt-2 rounded bg-input p-2 font-mono text-xs overflow-x-auto">{s.command}</pre>
                  )}
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}
