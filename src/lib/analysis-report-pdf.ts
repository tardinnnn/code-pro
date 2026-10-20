import type { AnalysisResult } from "@/lib/ai.functions";
import { categoryLabel, normalizeCategory } from "@/lib/dictionary-categories";

type RGB = [number, number, number];
// Paleta do protótipo "Guia de Estudo Aprofundado"
const BG: RGB = [11, 18, 32];
const CARD: RGB = [22, 32, 52];
const CARD_BORDER: RGB = [45, 60, 90];
const CODE_BG: RGB = [15, 23, 40];
const ACCENT: RGB = [56, 189, 248];
const GREEN: RGB = [74, 222, 128];
const TEXT: RGB = [226, 232, 240];
const MUTED: RGB = [148, 163, 184];
const COMMENT: RGB = [100, 116, 139];

function clean(s: unknown) {
  return String(s ?? "")
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...").replace(/→/g, "->")
    .replace(/\*\*|__/g, "")
    .replace(/^#+\s*/gm, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

/** Igual a clean(), mas preserva #, ** e afins (código). */
function cleanCode(s: unknown) {
  return String(s ?? "")
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...").replace(/→/g, "->")
    .replace(/\t/g, "  ")
    // eslint-disable-next-line no-control-regex
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF]/g, "");
}

function commentPrefix(lang: string) {
  const l = lang.toLowerCase();
  if (/python|ruby|shell|bash|yaml|r\b|perl/.test(l)) return "#";
  if (/sql|lua|haskell/.test(l)) return "--";
  return "//";
}

/** Gera código comentado a partir da análise linha por linha (fallback). */
function buildCommented(r: AnalysisResult, code: string) {
  const c = commentPrefix(r.detected_language || "");
  const notes = new Map((r.line_by_line ?? []).map((l) => [l.line, l.explanation]));
  return code.split("\n").map((ln, i) => (notes.get(i + 1) ? `${ln}  ${c} ${notes.get(i + 1)}` : ln)).join("\n");
}

export async function buildAnalysisPdf(r: AnalysisResult, filename: string, code: string): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 14, CW = W - M * 2, BOTTOM = H - 20;
  const rep = r.report ?? {};
  let y = M;

  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const stroke = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const paintBg = () => { fill(BG); doc.rect(0, 0, W, H, "F"); };
  const newPage = () => { doc.addPage(); paintBg(); y = M + 4; };
  const ensure = (h: number) => { if (y + h > BOTTOM) newPage(); };

  const sectionTitle = (t: string) => {
    ensure(16);
    y += 4;
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); color(ACCENT);
    doc.text(clean(t).toUpperCase(), M, y);
    y += 6;
  };

  /** Caixa com parágrafos "Rótulo: texto". */
  const card = (items: Array<[string, string]>) => {
    doc.setFontSize(9.5);
    const blocks = items.filter(([, t]) => t).map(([label, t]) => doc.splitTextToSize(`${label}: ${clean(t)}`, CW - 12) as string[]);
    if (!blocks.length) return;
    const h = blocks.reduce((s, b) => s + b.length * 4.6 + 3, 0) + 8;
    ensure(h);
    fill(CARD); stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, h, 2, 2, "FD");
    let yy = y + 8;
    items.filter(([, t]) => t).forEach(([label], bi) => {
      blocks[bi].forEach((ln, li) => {
        if (li === 0) {
          doc.setFont("helvetica", "bold");
          const lw = doc.getTextWidth(`${label}: `);
          doc.setFont("helvetica", "bold"); color(TEXT); doc.text(`${label}:`, M + 6, yy);
          doc.setFont("helvetica", "normal"); color(TEXT); doc.text(ln.slice(label.length + 2), M + 6 + lw, yy);
        } else { doc.setFont("helvetica", "normal"); doc.text(ln, M + 6, yy); }
        yy += 4.6;
      });
      yy += 3;
    });
    y += h + 4;
  };

  /** Bloco de código escuro, quebrando entre páginas. */
  const codeBlock = (src: string) => {
    doc.setFont("courier", "normal"); doc.setFontSize(7.2);
    const c = commentPrefix(r.detected_language || "");
    const lines: string[] = [];
    cleanCode(src).split("\n").forEach((ln) => (doc.splitTextToSize(ln || " ", CW - 10) as string[]).forEach((w) => lines.push(w)));
    const lh = 3.3;
    let i = 0;
    while (i < lines.length) {
      ensure(14);
      const fit = Math.max(1, Math.floor((BOTTOM - y - 8) / lh));
      const chunk = lines.slice(i, i + fit);
      const h = chunk.length * lh + 8;
      fill(CODE_BG); stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.roundedRect(M, y, CW, h, 2, 2, "FD");
      let yy = y + 5.5;
      chunk.forEach((ln) => {
        const idx = ln.indexOf(` ${c} `);
        const t = ln.trimStart();
        if (t.startsWith(c)) { color(COMMENT); doc.text(ln, M + 5, yy); }
        else if (idx > 0) {
          color(TEXT); doc.text(ln.slice(0, idx), M + 5, yy);
          color(COMMENT); doc.text(ln.slice(idx), M + 5 + doc.getTextWidth(ln.slice(0, idx)), yy);
        } else { color(TEXT); doc.text(ln, M + 5, yy); }
        yy += lh;
      });
      y += h + 4;
      i += chunk.length;
      if (i < lines.length) newPage();
    }
  };

  /** Duas caixas lado a lado com título colorido. */
  const twoCards = (pairs: Array<[string, string]>) => {
    const gap = 5, bw = (CW - gap) / 2;
    doc.setFontSize(9.2);
    const wrapped = pairs.map(([, t]) => doc.splitTextToSize(clean(t) || "-", bw - 10) as string[]);
    const h = Math.max(...wrapped.map((w) => w.length)) * 4.4 + 16;
    ensure(h);
    pairs.forEach(([title], i) => {
      const x = M + i * (bw + gap);
      fill(CARD); stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.roundedRect(x, y, bw, h, 2, 2, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); color(ACCENT); doc.text(clean(title), x + 5, y + 7);
      stroke(CARD_BORDER); doc.line(x + 5, y + 9.5, x + bw - 5, y + 9.5);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9.2); color(TEXT); doc.text(wrapped[i], x + 5, y + 15);
    });
    y += h + 4;
  };

  // ---------- Cabeçalho ----------
  paintBg();
  fill(ACCENT); doc.roundedRect(M, y, 46, 5.5, 1, 1, "F");
  doc.setFont("helvetica", "bold"); doc.setFontSize(6.8); color(BG);
  doc.text("GUIA DE ESTUDO & GUIA TÉCNICO", M + 23, y + 3.8, { align: "center" });
  y += 13;
  const title = rep.title || filename || "snippet";
  doc.setFontSize(19); color(TEXT);
  const tl = doc.splitTextToSize(clean(`Análise de Código: ${title}`), CW) as string[];
  doc.text(tl, M, y); y += tl.length * 7.5;
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); color(MUTED);
  doc.text(clean(`Relatório Gerado por Arsenal.tech | Módulo: ${rep.module || r.detected_language}`), M, y);
  y += 8;

  const badges: Array<[string, string]> = [
    [r.detected_language || "-", "Linguagem Base"],
    [rep.category || categoryLabel(normalizeCategory(r.knowledge_required?.[0]?.category ?? "conceito")), "Categoria"],
    [rep.level || "-", "Nível de Conhecimento"],
  ];
  const bw = (CW - 8) / 3;
  badges.forEach(([v, l], i) => {
    const x = M + i * (bw + 4);
    fill(CARD); stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.roundedRect(x, y, bw, 17, 2, 2, "FD");
    doc.setFont("helvetica", "bold"); doc.setFontSize(12); color(GREEN);
    doc.text(clean(v).slice(0, 26), x + bw / 2, y + 8, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); color(MUTED);
    doc.text(l, x + bw / 2, y + 13.5, { align: "center" });
  });
  y += 23;

  // 1
  sectionTitle("1. Visão geral & problema resolvido");
  card([["Problema Resolvido", rep.problem_solved || r.purpose || r.summary], ["Tema Central", rep.central_theme || r.summary]]);

  // 2
  const techRows = rep.tech_table?.length
    ? rep.tech_table.map((t) => [t.name, t.role, t.prior_knowledge])
    : (r.technologies ?? []).map((t) => {
        const k = r.knowledge_required?.find((x) => x.title.toLowerCase().includes(t.name.toLowerCase()));
        return [t.name, t.role, k?.title ?? "-"];
      });
  if (techRows.length) {
    sectionTitle("2. Tecnologias, ecossistema & pré-requisitos");
    autoTable(doc, {
      startY: y, margin: { left: M, right: M, bottom: 22 },
      head: [["Tecnologia / Recurso", "Função no Código", "Conhecimento Prévio Necessário"]],
      body: techRows.map((row) => row.map(clean)),
      theme: "grid",
      styles: { fontSize: 8.3, cellPadding: 2.4, textColor: TEXT, fillColor: CARD, lineColor: CARD_BORDER, lineWidth: 0.2, valign: "top" },
      headStyles: { fillColor: CODE_BG, textColor: ACCENT, fontStyle: "bold" },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 45 } },
      willDrawPage: (d) => { if (d.pageNumber > 1) paintBg(); },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 4;
  }

  // 3
  sectionTitle("3. Impacto na arquitetura do sistema");
  twoCards([
    ["Backend & Lógica de Negócio", rep.backend_impact || r.operational_impact || "Não informado."],
    ["Frontend & Banco de Dados", rep.frontend_db_impact || r.visual_impact || "Não informado."],
  ]);

  // 4
  const reqs = rep.execution_requirements || (r.prerequisites ?? []).map((p) => `${p.title} (${p.why})`).join("; ");
  if (reqs) { sectionTitle("4. Pré-requisitos para execução"); card([["Ferramentas Necessárias", reqs]]); }

  // 5
  newPage();
  sectionTitle("5. Análise linha por linha (código comentado)");
  doc.setFont("helvetica", "normal"); doc.setFontSize(9); color(TEXT);
  const intro = doc.splitTextToSize("Abaixo está o código integral contendo comentários explicativos em cada linha, detalhando a função e a intenção técnica de cada instrução:", CW) as string[];
  doc.text(intro, M, y); y += intro.length * 4.4 + 3;
  codeBlock(rep.commented_code || buildCommented(r, code.slice(0, 40_000)));

  // 6
  const refactored = rep.refactored_code || (r.refactor_suggestions ?? []).map((s) => `${commentPrefix(r.detected_language || "")} ${s.title}\n${s.improved}`).join("\n\n");
  const critique = rep.critique || (r.refactor_suggestions ?? []).map((s) => s.explanation).join(" ");
  const issues = [...(r.bugs ?? []), ...(r.security_issues ?? [])];
  if (critique || refactored || issues.length) {
    newPage();
    sectionTitle("6. Análise de eficiência & refatoração (clean code)");
    if (critique) card([["Crítica do Código Original", critique]]);
    if (issues.length) {
      card(issues.slice(0, 8).map((b) => [`[${b.severity.toUpperCase()}] ${clean(b.title)}${b.line ? ` (linha ${b.line})` : ""}`, b.description] as [string, string]));
    }
    if (refactored) {
      ensure(20); y += 3;
      doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); color(TEXT);
      doc.text("Versão Otimizada e Refatorada (Padrão de Produção)", M, y); y += 5;
      codeBlock(refactored);
    }
  }

  // 7
  const path = rep.study_path?.length ? rep.study_path : (r.knowledge_required ?? []).map((k) => ({ title: k.title, description: k.description.split("\n").find((l) => l.trim() && !l.startsWith("#")) ?? "" }));
  if (path.length) {
    sectionTitle("7. Roteiro de estudos (trilha do Dicionário Global)");
    const gap = 5, cw2 = (CW - gap) / 2;
    for (let i = 0; i < path.length; i += 2) {
      const pair = path.slice(i, i + 2);
      doc.setFontSize(9);
      const wr = pair.map((p) => doc.splitTextToSize(clean(p.description), cw2 - 10).slice(0, 6) as string[]);
      const h = Math.max(...wr.map((w) => w.length)) * 4.3 + 17;
      ensure(h);
      pair.forEach((p, j) => {
        const x = M + j * (cw2 + gap);
        fill(CARD); stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.roundedRect(x, y, cw2, h, 2, 2, "FD");
        doc.setFont("helvetica", "bold"); doc.setFontSize(10); color(ACCENT);
        doc.text(clean(`${i + j + 1}. ${p.title}`).slice(0, 48), x + 5, y + 7);
        stroke(CARD_BORDER); doc.line(x + 5, y + 9.5, x + cw2 - 5, y + 9.5);
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); color(TEXT); doc.text(wr[j], x + 5, y + 15);
      });
      y += h + 4;
    }
  }

  // Rodapé
  const total = doc.getNumberOfPages();
  for (let p = 1; p <= total; p++) {
    doc.setPage(p);
    stroke(CARD_BORDER); doc.setLineWidth(0.3); doc.line(M, H - 13, W - M, H - 13);
    doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); color(MUTED);
    doc.text("Arsenal.tech - Guia de Estudo Aprofundado", M, H - 8);
    doc.text(`Página ${p} de ${total}`, W - M, H - 8, { align: "right" });
  }

  return doc.output("blob");
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
