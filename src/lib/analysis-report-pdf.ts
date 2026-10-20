import type { AnalysisResult } from "@/lib/ai.functions";
import { categoryLabel, normalizeCategory } from "@/lib/dictionary-categories";
import coverUrl from "@/assets/report-cover.jpg";

type RGB = [number, number, number];
const NAVY: RGB = [12, 27, 58];
const TEAL: RGB = [20, 184, 166];
const CYAN: RGB = [34, 170, 230];
const INK: RGB = [30, 35, 45];
const MUTED: RGB = [100, 110, 125];
const SOFT: RGB = [240, 246, 250];
const SEV: Record<string, RGB> = { alta: [220, 60, 60], media: [230, 160, 30], baixa: [120, 130, 145] };

/** Fontes padrão do PDF só aceitam Latin-1: troca o que não cabe. */
function clean(s: unknown) {
  return String(s ?? "")
    .replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[–—]/g, "-").replace(/…/g, "...").replace(/→/g, "->")
    .replace(/\*\*|__|`/g, "")
    .replace(/^#+\s*/gm, "")
    // eslint-disable-next-line no-control-regex
    .replace(/[^\x09\x0A\x0D\x20-\x7E\xA0-\xFF]/g, "");
}

async function loadImage(url: string) {
  const res = await fetch(url);
  const blob = await res.blob();
  return await new Promise<string>((r) => {
    const fr = new FileReader();
    fr.onload = () => r(fr.result as string);
    fr.readAsDataURL(blob);
  });
}

export async function buildAnalysisPdf(r: AnalysisResult, filename: string, code: string): Promise<Blob> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = 210, H = 297, M = 16, CW = W - M * 2;
  let y = M;
  let section = 0;

  const newPage = () => { doc.addPage(); y = M; };
  const ensure = (h: number) => { if (y + h > H - 18) newPage(); };
  const color = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const fill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);

  const para = (text: string, size = 10.5, c: RGB = INK, style: "normal" | "bold" | "italic" = "normal", indent = 0) => {
    doc.setFont("helvetica", style); doc.setFontSize(size); color(c);
    const lines = doc.splitTextToSize(clean(text), CW - indent);
    const lh = size * 0.45;
    for (const ln of lines) { ensure(lh); doc.text(ln, M + indent, y); y += lh; }
    y += 2;
  };

  const heading = (title: string, subtitle?: string) => {
    section += 1;
    ensure(24);
    y += 3;
    fill(NAVY); doc.roundedRect(M, y, CW, 12, 2, 2, "F");
    fill(TEAL); doc.circle(M + 7, y + 6, 4, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(255, 255, 255);
    doc.text(String(section), M + 7, y + 7.3, { align: "center" });
    doc.setFontSize(13); doc.text(clean(title), M + 14, y + 8);
    y += 17;
    if (subtitle) para(subtitle, 9.5, MUTED, "italic");
  };

  const tip = (label: string, text: string) => {
    doc.setFontSize(9.5);
    const lines = doc.splitTextToSize(clean(text), CW - 12);
    const h = lines.length * 4.3 + 10;
    ensure(h);
    fill(SOFT); doc.roundedRect(M, y, CW, h, 2, 2, "F");
    fill(TEAL); doc.rect(M, y, 1.6, h, "F");
    doc.setFont("helvetica", "bold"); color(TEAL); doc.text(clean(label), M + 6, y + 6);
    doc.setFont("helvetica", "normal"); color(INK); doc.text(lines, M + 6, y + 11);
    y += h + 4;
  };

  // ---------- Capa ----------
  fill(NAVY); doc.rect(0, 0, W, H, "F");
  try { doc.addImage(await loadImage(coverUrl), "JPEG", 0, 30, W, W / 2); } catch { /* sem imagem */ }
  doc.setFont("helvetica", "bold"); doc.setFontSize(26); doc.setTextColor(255, 255, 255);
  doc.text("Relatório de análise de código", M, 160);
  doc.setFont("helvetica", "normal"); doc.setFontSize(12); color(TEAL);
  doc.text(clean(`Arquivo: ${filename || "snippet"}`), M, 172);
  doc.setTextColor(200, 210, 225);
  doc.text(clean(`Linguagem / tecnologia: ${r.detected_language}`), M, 180);
  doc.text(`Gerado em ${new Date().toLocaleString("pt-BR")}`, M, 188);
  // Resumo em números
  const stats: Array<[string, number]> = [
    ["Linhas explicadas", r.line_by_line?.length ?? 0],
    ["Temas de estudo", r.knowledge_required?.length ?? 0],
    ["Problemas", (r.bugs?.length ?? 0) + (r.security_issues?.length ?? 0)],
    ["Melhorias", r.refactor_suggestions?.length ?? 0],
  ];
  const bw = (CW - 9) / 4;
  stats.forEach(([l, n], i) => {
    const x = M + i * (bw + 3);
    doc.setFillColor(25, 45, 85); doc.roundedRect(x, 205, bw, 26, 2, 2, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(20); color(TEAL); doc.text(String(n), x + bw / 2, 219, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(200, 210, 225); doc.text(l, x + bw / 2, 226, { align: "center" });
  });
  doc.setFontSize(9); doc.setTextColor(150, 165, 185);
  doc.text("Como ler: siga as seções na ordem. Cada uma termina com uma dica prática.", M, 255);
  doc.text("arsenal.tech", M, 285);

  // ---------- Conteúdo ----------
  newPage();
  heading("O que este código faz", "Visão geral, em linguagem simples, antes de entrar nos detalhes.");
  para(r.purpose || r.summary);
  tip("Em uma frase", r.summary);

  if (r.technologies?.length) {
    heading("Tecnologias utilizadas", "Cada caixa é uma peça do código e o papel que ela cumpre.");
    // Diagrama: caixas conectadas
    const cols = 2, gap = 6, boxW = (CW - gap) / cols;
    r.technologies.forEach((t, i) => {
      doc.setFontSize(9);
      const lines = doc.splitTextToSize(clean(t.role), boxW - 8).slice(0, 4);
      const h = 12 + lines.length * 4;
      if (i % cols === 0) ensure(h + 4);
      const x = M + (i % cols) * (boxW + gap);
      fill(SOFT); doc.setDrawColor(CYAN[0], CYAN[1], CYAN[2]); doc.setLineWidth(0.5);
      doc.roundedRect(x, y, boxW, h, 2, 2, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); color(NAVY); doc.text(clean(t.name), x + 4, y + 7);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); color(MUTED); doc.text(lines, x + 4, y + 12);
      if (i % cols === cols - 1 || i === r.technologies!.length - 1) y += h + 4;
    });
    y += 2;
  }

  heading("O que ele causa no sistema", "O efeito por trás das telas e o efeito que quem usa enxerga.");
  tip("Operacionalmente (bastidores)", r.operational_impact || "Não informado.");
  tip("Visualmente (na tela)", r.visual_impact || "Não informado.");

  if (r.line_by_line?.length) {
    heading("Análise linha por linha", "Leia a coluna 'O que faz' e depois 'O que implica' para entender o encaixe de cada linha.");
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      head: [["Linha", "Código", "O que faz", "O que implica no bloco"]],
      body: r.line_by_line.map((l) => [String(l.line), clean(l.code), clean(l.explanation), clean(l.implication)]),
      styles: { fontSize: 8, cellPadding: 2, textColor: INK, valign: "top" },
      headStyles: { fillColor: NAVY, textColor: [255, 255, 255], fontStyle: "bold" },
      alternateRowStyles: { fillColor: SOFT },
      columnStyles: { 0: { cellWidth: 13, halign: "center", textColor: TEAL, fontStyle: "bold" }, 1: { cellWidth: 48, font: "courier", fontSize: 7.5 } },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  }

  if (r.knowledge_required?.length) {
    heading("O que estudar para escrever algo assim", "Roteiro de estudo: comece pelo primeiro item e avance.");
    r.knowledge_required.forEach((k, i) => {
      ensure(18);
      fill(TEAL); doc.circle(M + 3.5, y - 1.2, 3.5, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
      doc.text(String(i + 1), M + 3.5, y, { align: "center" });
      doc.setFontSize(11.5); color(NAVY); doc.text(clean(k.title), M + 10, y);
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); color(CYAN);
      doc.text(clean(categoryLabel(normalizeCategory(k.category))), M + 10, y + 4.5);
      y += 9;
      para(k.description, 9.5, INK, "normal", 10);
    });
    tip("Dica", "Esses temas já estão no Dicionário Global e viraram questões na Biblioteca de questões para você praticar.");
  }

  const issues = [...(r.bugs ?? []).map((b) => ({ ...b, kind: "Bug" })), ...(r.security_issues ?? []).map((b) => ({ ...b, kind: "Segurança" }))];
  if (issues.length) {
    heading("Problemas encontrados", "Gráfico por gravidade e, em seguida, a lista completa.");
    // Gráfico de barras por gravidade
    const counts = ["alta", "media", "baixa"].map((s) => [s, issues.filter((i) => i.severity === s).length] as const);
    const max = Math.max(1, ...counts.map((c) => c[1]));
    ensure(34);
    counts.forEach(([s, n], i) => {
      const by = y + i * 10;
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); color(INK);
      doc.text(s === "media" ? "Média" : s === "alta" ? "Alta" : "Baixa", M, by + 5);
      fill(SOFT); doc.roundedRect(M + 18, by, CW - 30, 7, 1.5, 1.5, "F");
      fill(SEV[s]); if (n) doc.roundedRect(M + 18, by, ((CW - 30) * n) / max, 7, 1.5, 1.5, "F");
      doc.text(String(n), M + CW - 8, by + 5);
    });
    y += 36;
    autoTable(doc, {
      startY: y,
      margin: { left: M, right: M },
      head: [["Gravidade", "Tipo", "Problema", "Explicação"]],
      body: issues.map((b) => [b.severity, b.kind, clean(b.title) + (b.line ? ` (linha ${b.line})` : ""), clean(b.description)]),
      styles: { fontSize: 8.5, cellPadding: 2, valign: "top" },
      headStyles: { fillColor: NAVY },
      columnStyles: { 0: { cellWidth: 20, fontStyle: "bold" }, 1: { cellWidth: 20 }, 2: { cellWidth: 45 } },
      didParseCell: (d) => { if (d.section === "body" && d.column.index === 0) d.cell.styles.textColor = SEV[String(d.cell.raw)] ?? INK; },
    });
    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
  }

  if (r.refactor_suggestions?.length) {
    heading("Sugestões de melhoria", "Compare o antes e o depois de cada trecho.");
    r.refactor_suggestions.forEach((s) => {
      para(s.title, 11, NAVY, "bold");
      para(s.explanation, 9.5, MUTED);
      autoTable(doc, {
        startY: y, margin: { left: M, right: M },
        head: [["Antes", "Depois"]],
        body: [[clean(s.original), clean(s.improved)]],
        styles: { font: "courier", fontSize: 7.5, cellPadding: 2.5, valign: "top" },
        headStyles: { font: "helvetica", fillColor: NAVY },
        columnStyles: { 0: { fillColor: [253, 240, 240] }, 1: { fillColor: [235, 250, 245] } },
      });
      y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 6;
    });
  }

  heading("Código analisado", "Cópia do código original para consulta.");
  doc.setFont("courier", "normal"); doc.setFontSize(7.5); color(INK);
  clean(code.slice(0, 40_000)).split("\n").forEach((ln, i) => {
    const wrapped = doc.splitTextToSize(`${String(i + 1).padStart(4, " ")}  ${ln}`, CW);
    for (const w of wrapped) { ensure(3.6); doc.text(w, M, y); y += 3.6; }
  });

  // Rodapé com numeração
  const total = doc.getNumberOfPages();
  for (let p = 2; p <= total; p++) {
    doc.setPage(p);
    doc.setDrawColor(220, 225, 232); doc.line(M, H - 12, W - M, H - 12);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); color(MUTED);
    doc.text(clean(`Relatório · ${filename || "snippet"}`), M, H - 7);
    doc.text(`Página ${p} de ${total}`, W - M, H - 7, { align: "right" });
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
