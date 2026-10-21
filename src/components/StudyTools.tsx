import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Headphones, Video, FileText, ListChecks, Table2, Presentation, Network, Layers, BarChart3, Loader2, Play, Square, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { toast } from "sonner";
import { generateStudyMaterial, type StudyKind, type StudyOutput, type MindNode } from "@/lib/study-tools.functions";

const TOOLS: { kind: StudyKind; label: string; icon: typeof Headphones }[] = [
  { kind: "audio", label: "Resumo em áudio", icon: Headphones },
  { kind: "video", label: "Resumo em vídeo", icon: Video },
  { kind: "report", label: "Relatório", icon: FileText },
  { kind: "quiz", label: "Teste (Quiz)", icon: ListChecks },
  { kind: "table", label: "Tabela de dados", icon: Table2 },
  { kind: "slides", label: "Apresentação", icon: Presentation },
  { kind: "mindmap", label: "Mapa mental", icon: Network },
  { kind: "flashcards", label: "Flashcards", icon: Layers },
  { kind: "infographic", label: "Infográfico", icon: BarChart3 },
];

export function StudyTools() {
  const [kind, setKind] = useState<StudyKind>("audio");
  const [text, setText] = useState("");
  const [yt, setYt] = useState("");
  const [out, setOut] = useState<StudyOutput | null>(null);
  const gen = useMutation({
    mutationFn: () => generateStudyMaterial({ data: { kind, text, youtubeUrl: kind === "video" ? yt : undefined } }),
    onSuccess: setOut,
    onError: (e) => toast.error(e instanceof Error ? e.message : "Falha ao gerar"),
  });

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-xl font-bold">Materiais de estudo</h2>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {TOOLS.map((t) => (
          <button key={t.kind} onClick={() => { setKind(t.kind); setOut(null); }}
            className={`flex flex-col items-center gap-1 rounded-lg border p-3 text-xs font-medium transition ${kind === t.kind ? "border-primary bg-primary/15 text-primary" : "border-border hover:border-primary/60"}`}>
            <t.icon className="h-5 w-5" />{t.label}
          </button>
        ))}
      </div>
      {kind === "video" && (
        <input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="Link do YouTube (ou cole a transcrição abaixo)" className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm" />
      )}
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} placeholder="Cole um texto, código ou escreva um tema..." className="w-full rounded-lg border border-border bg-input px-4 py-3 text-sm" />
      <button onClick={() => gen.mutate()} disabled={gen.isPending || (!text.trim() && !(kind === "video" && yt.trim()))}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
        {gen.isPending ? <><Loader2 className="h-4 w-4 animate-spin" /> Gerando...</> : `Gerar ${TOOLS.find((t) => t.kind === kind)!.label.toLowerCase()}`}
      </button>
      {out && <div className="border-t border-border pt-4"><h3 className="mb-3 text-lg font-bold">{out.title}</h3><Output o={out} /></div>}
    </div>
  );
}

function Output({ o }: { o: StudyOutput }) {
  switch (o.kind) {
    case "audio": return <Audio text={o.summary} />;
    case "video": return <div className="space-y-3"><Audio text={o.summary} /><ul className="list-disc space-y-1 pl-5">{o.key_points?.map((k, i) => <li key={i}>{k}</li>)}</ul></div>;
    case "report": return <Report o={o} />;
    case "quiz": return <Quiz o={o} />;
    case "table": return (
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{o.columns.map((c, i) => <th key={i} className="border-b border-border p-2 text-left font-bold">{c}</th>)}</tr></thead>
        <tbody>{o.rows.map((r, i) => <tr key={i} className="odd:bg-muted/30">{r.map((c, j) => <td key={j} className="border-b border-border/50 p-2">{c}</td>)}</tr>)}</tbody></table></div>);
    case "slides": return <Slides o={o} />;
    case "mindmap": return <div className="overflow-x-auto"><Mind n={o.root} root /></div>;
    case "flashcards": return <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{o.cards.map((c, i) => <Flash key={i} c={c} />)}</div>;
    case "infographic": return (
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">{o.highlights.map((h, i) => <div key={i} className="rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm"><b className="mr-2 text-primary">{i + 1}</b>{h}</div>)}</div>
        <div className="h-72"><ResponsiveContainer><BarChart data={o.metrics} layout="vertical" margin={{ left: 40 }}>
          <XAxis type="number" domain={[0, 100]} stroke="var(--color-muted-foreground)" /><YAxis type="category" dataKey="label" width={110} stroke="var(--color-muted-foreground)" fontSize={12} />
          <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }} /><Bar dataKey="value" fill="var(--color-primary)" radius={4} />
        </BarChart></ResponsiveContainer></div>
      </div>);
  }
}

function Audio({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);
  const play = () => {
    if (!("speechSynthesis" in window)) return toast.error("Seu navegador não tem leitura em voz alta.");
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR";
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("pt"));
    if (v) u.voice = v;
    u.onend = () => setSpeaking(false);
    speechSynthesis.speak(u); setSpeaking(true);
  };
  return (
    <div className="space-y-3">
      <button onClick={() => (speaking ? (speechSynthesis.cancel(), setSpeaking(false)) : play())} className="inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 font-semibold text-primary">
        {speaking ? <><Square className="h-4 w-4" /> Parar</> : <><Play className="h-4 w-4" /> Ouvir resumo</>}
      </button>
      <p className="whitespace-pre-line leading-relaxed">{text}</p>
    </div>
  );
}

function Report({ o }: { o: Extract<StudyOutput, { kind: "report" }> }) {
  const pdf = async () => {
    const { jsPDF } = await import("jspdf");
    const d = new jsPDF(); let y = 20;
    const line = (t: string, size: number, bold = false) => {
      d.setFont("helvetica", bold ? "bold" : "normal"); d.setFontSize(size);
      for (const l of d.splitTextToSize(t, 180)) { if (y > 280) { d.addPage(); y = 20; } d.text(l, 15, y); y += size * 0.5; }
      y += 3;
    };
    line(o.title, 18, true);
    o.sections.forEach((s) => { line(s.heading, 13, true); line(s.body, 11); });
    d.save(`${o.title.slice(0, 40)}.pdf`);
  };
  return (
    <div className="space-y-4">
      <button onClick={pdf} className="inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 font-semibold text-primary"><Download className="h-4 w-4" /> Baixar PDF</button>
      {o.sections.map((s, i) => <div key={i}><h4 className="text-base font-bold">{s.heading}</h4><p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{s.body}</p></div>)}
    </div>
  );
}

function Quiz({ o }: { o: Extract<StudyOutput, { kind: "quiz" }> }) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const score = o.questions.filter((q, i) => picks[i] === q.correct_index).length;
  return (
    <div className="space-y-5">
      {o.questions.map((q, i) => (
        <div key={i}>
          <p className="mb-2 font-semibold">{i + 1}. {q.question}</p>
          <div className="space-y-1.5">{q.options.map((op, j) => {
            const done = picks[i] !== undefined;
            const cls = !done ? "border-border hover:border-primary" : j === q.correct_index ? "border-success bg-success/15" : picks[i] === j ? "border-destructive bg-destructive/15" : "border-border opacity-60";
            return <button key={j} disabled={done} onClick={() => setPicks({ ...picks, [i]: j })} className={`block w-full rounded-lg border p-2 text-left text-sm ${cls}`}>{op}</button>;
          })}</div>
          {picks[i] !== undefined && <p className="mt-2 text-sm text-muted-foreground">{q.explanation}</p>}
        </div>
      ))}
      <p className="font-bold">Acertos: {score} de {o.questions.length}</p>
    </div>
  );
}

function Slides({ o }: { o: Extract<StudyOutput, { kind: "slides" }> }) {
  const [i, setI] = useState(0);
  const s = o.slides[i];
  return (
    <div>
      <div className="flex aspect-video flex-col justify-center rounded-xl border-2 border-primary/50 bg-background p-8 sm:p-12">
        <h4 className="mb-6 text-2xl font-bold text-primary sm:text-3xl">{s.title}</h4>
        <ul className="list-disc space-y-2 pl-6 text-base sm:text-lg">{s.bullets.map((b, k) => <li key={k}>{b}</li>)}</ul>
      </div>
      <div className="mt-3 flex items-center justify-center gap-4">
        <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} className="rounded-lg border border-border p-2 disabled:opacity-40" aria-label="Anterior"><ChevronLeft /></button>
        <span className="text-sm">{i + 1} / {o.slides.length}</span>
        <button onClick={() => setI(Math.min(o.slides.length - 1, i + 1))} disabled={i === o.slides.length - 1} className="rounded-lg border border-border p-2 disabled:opacity-40" aria-label="Próximo"><ChevronRight /></button>
      </div>
    </div>
  );
}

function Mind({ n, root }: { n: MindNode; root?: boolean }) {
  return (
    <div className="flex items-center gap-4">
      <div className={`shrink-0 rounded-lg border px-3 py-2 text-sm ${root ? "border-primary bg-primary text-primary-foreground font-bold" : "border-primary/50 bg-primary/10"}`}>{n.label}</div>
      {!!n.children?.length && (
        <div className="space-y-2 border-l-2 border-primary/40 pl-4">{n.children.map((c, i) => <Mind key={i} n={c} />)}</div>
      )}
    </div>
  );
}

function Flash({ c }: { c: { front: string; back: string } }) {
  const [flip, setFlip] = useState(false);
  return (
    <button onClick={() => setFlip(!flip)} className={`min-h-36 rounded-xl border-2 p-4 text-left transition ${flip ? "border-primary bg-primary/15" : "border-border bg-background"}`}>
      <span className="mb-2 block text-xs uppercase text-muted-foreground">{flip ? "Resposta" : "Pergunta"} · toque para virar</span>
      <span className="font-medium">{flip ? c.back : c.front}</span>
    </button>
  );
}
