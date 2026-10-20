import type { AnalysisResult } from "@/lib/ai.functions";
import { categoryLabel } from "@/lib/dictionary-categories";

/** Monta o relatório completo da análise em Markdown. */
export function buildAnalysisReport(r: AnalysisResult, filename: string, code: string) {
  const L: string[] = [];
  const date = new Date().toLocaleString("pt-BR");
  L.push(`# Relatório de análise de código`, ``, `**Arquivo:** ${filename || "snippet"}  `, `**Data:** ${date}  `, `**Linguagem/tecnologia:** ${r.detected_language}`, ``);

  L.push(`## 1. O que este código faz`, ``, r.purpose || r.summary, ``);

  if (r.technologies?.length) {
    L.push(`## 2. Tecnologias utilizadas`, ``);
    r.technologies.forEach((t) => L.push(`- **${t.name}** — ${t.role}`));
    L.push(``);
  }

  L.push(`## 3. Impacto operacional`, ``, r.operational_impact || "—", ``);
  L.push(`## 4. Impacto visual no sistema`, ``, r.visual_impact || "—", ``);

  if (r.line_by_line?.length) {
    L.push(`## 5. Análise linha por linha`, ``);
    r.line_by_line.forEach((l) => {
      L.push(`### Linha ${l.line}`, ``, "```", l.code, "```", ``, `**O que faz:** ${l.explanation}  `, `**O que implica no bloco:** ${l.implication}`, ``);
    });
  }

  if (r.knowledge_required?.length) {
    L.push(`## 6. O que estudar para escrever um código assim`, ``);
    r.knowledge_required.forEach((k) => {
      L.push(`### ${k.title} _(${categoryLabel(k.category)})_`, ``, k.description, ``);
    });
  }

  const issues = [...(r.bugs ?? []), ...(r.security_issues ?? [])];
  if (issues.length) {
    L.push(`## 7. Problemas encontrados`, ``);
    issues.forEach((b) => L.push(`- **[${b.severity}] ${b.title}**${b.line ? ` (linha ${b.line})` : ""} — ${b.description}`));
    L.push(``);
  }

  if (r.refactor_suggestions?.length) {
    L.push(`## 8. Sugestões de melhoria`, ``);
    r.refactor_suggestions.forEach((s) => L.push(`### ${s.title}`, ``, s.explanation, ``, "```", s.improved, "```", ``));
  }

  L.push(`## Código analisado`, ``, "```", code.slice(0, 60_000), "```", ``);
  return L.join("\n");
}

export function downloadText(content: string, name: string) {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
