import { useEffect, useRef, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { Headphones, Video, FileText, ListChecks, Table2, Presentation, Network, Layers, BarChart3, Loader2, Play, Square, ChevronLeft, ChevronRight, Download, Sparkles, X, Plus, Minus, ArrowDown, Maximize2 } from "lucide-react";
import { toast } from "sonner";
import { generateStudyMaterial, STUDY_KINDS, type StudyKind, type StudyOutput, type MindNode } from "@/lib/study-tools.functions";

const TOOLS: { kind: StudyKind; label: string; icon: typeof Headphones }[] = [
  { kind: "audio", label: "Resumo em áudio", icon: Headphones },
  { kind: "video", label: "Roteiro de vídeo", icon: Video },
  { kind: "report", label: "Relatório", icon: FileText },
  { kind: "quiz", label: "Teste (Quiz)", icon: ListChecks },
  { kind: "table", label: "Tabela de dados", icon: Table2 },
  { kind: "slides", label: "Apresentação", icon: Presentation },
  { kind: "mindmap", label: "Mapa mental", icon: Network },
  { kind: "flashcards", label: "Flashcards", icon: Layers },
  { kind: "infographic", label: "Infográfico", icon: BarChart3 },
];

type Status = "idle" | "loading" | "done" | "error";

/** `seed` muda (nonce) quando a tela Aprender gera um estudo: preenche o texto e gera só o material da aba atual; os demais geram sob demanda ao abrir a aba. */
export function StudyTools({ seed }: { seed?: { text: string; n: number } }) {
  const [kind, setKind] = useState<StudyKind>("mindmap");
  const [text, setText] = useState("");
  const [yt, setYt] = useState("");
  const [outs, setOuts] = useState<Partial<Record<StudyKind, StudyOutput>>>({});
  const [status, setStatus] = useState<Partial<Record<StudyKind, Status>>>({});
  const busy = Object.values(status).some((s) => s === "loading");

  const runAll = (src: string, link?: string) => {
    if (!src.trim() && !link?.trim()) return;
    setOuts({});
    setStatus(Object.fromEntries(STUDY_KINDS.map((k) => [k, "loading"])));
    let failed = 0;
    STUDY_KINDS.forEach((k) => {
      generateStudyMaterial({ data: { kind: k, text: src, youtubeUrl: k === "video" ? link : undefined } })
        .then((o) => { setOuts((p) => ({ ...p, [k]: o })); setStatus((p) => ({ ...p, [k]: "done" })); })
        .catch((e) => {
          setStatus((p) => ({ ...p, [k]: "error" }));
          if (!failed++) toast.error(e instanceof Error ? e.message : "Falha ao gerar");
        });
    });
  };

  const runOne = (k: StudyKind, src: string, link?: string) => {
    if (!src.trim() && !link?.trim()) return;
    setStatus((p) => ({ ...p, [k]: "loading" }));
    generateStudyMaterial({ data: { kind: k, text: src, youtubeUrl: k === "video" ? link : undefined } })
      .then((o) => { setOuts((p) => ({ ...p, [k]: o })); setStatus((p) => ({ ...p, [k]: "done" })); })
      .catch((e) => {
        setStatus((p) => ({ ...p, [k]: "error" }));
        toast.error(e instanceof Error ? e.message : "Falha ao gerar");
      });
  };

  useEffect(() => {
    if (seed?.text.trim()) { setText(seed.text); runOne(kind, seed.text); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.n]);

  function openTool(k: StudyKind) {
    setKind(k);
    // Sob demanda: abrir a aba gera só aquele material (1 chamada de IA),
    // em vez dos 9 de uma vez. "Gerar todos" continua disponível como opção explícita.
    if (!outs[k] && status[k] !== "loading" && (text.trim() || yt.trim())) runOne(k, text, yt);
  }

  const out = outs[kind];
  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5">
      <h2 className="text-xl font-bold">Materiais de estudo</h2>
      <p className="text-sm text-muted-foreground">
        Escreva um tema ou cole um código: cada material é gerado ao abrir a aba (1 chamada de IA por material). O
        botão abaixo gera os 9 de uma vez, se você quiser todos.
      </p>
      <input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="Link do YouTube para o roteiro em vídeo (opcional)" aria-label="Link do YouTube para o roteiro em vídeo (opcional)" className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm" />
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} placeholder="Cole um texto, código ou escreva um tema..." aria-label="Texto, código ou tema dos materiais" className="w-full rounded-lg border border-border bg-input px-4 py-3 text-sm" />
      <button onClick={() => runAll(text, yt)} disabled={busy || (!text.trim() && !yt.trim())}
        className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">
        {busy ? <><Loader2 className="h-4 w-4 animate-spin" /> Gerando tudo...</> : <><Sparkles className="h-4 w-4" /> Gerar todos os materiais</>}
      </button>

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-9">
        {TOOLS.map((t) => {
          const st = status[t.kind];
          return (
            <button key={t.kind} onClick={() => openTool(t.kind)}
              className={`relative flex flex-col items-center gap-1 rounded-lg border p-3 text-xs font-medium transition ${kind === t.kind ? "border-primary bg-primary/15 text-primary" : "border-border hover:border-primary/60"}`}>
              <t.icon className="h-5 w-5" />{t.label}
              {st === "loading" && <Loader2 className="absolute right-1 top-1 h-3 w-3 animate-spin text-muted-foreground" />}
              {st === "done" && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-success" />}
              {st === "error" && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-destructive" />}
            </button>
          );
        })}
      </div>

      {kind === "video" && !out && status[kind] !== "loading" && (
        <p className="text-xs text-muted-foreground">O material “em vídeo” é um roteiro narrado com pontos-chave (áudio do navegador), não um arquivo de vídeo.</p>
      )}
      {kind === "audio" && !out && status[kind] !== "loading" && (
        <p className="text-xs text-muted-foreground">O áudio é lido pela voz do seu navegador (sem arquivo gerado).</p>
      )}
      {status[kind] === "loading" && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Preparando {TOOLS.find((t) => t.kind === kind)!.label.toLowerCase()}...</p>}
      {status[kind] === "error" && <p className="text-sm text-destructive">Não foi possível gerar este material. Tente gerar novamente.</p>}
      {out && <div className="border-t border-border pt-4"><h3 className="mb-3 text-lg font-bold">{out.title}</h3><Output o={out} /></div>}
    </div>
  );
}

function Win({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-lg border-2 border-primary/60 bg-background ${className}`}>
      <div className="flex items-center justify-between border-b-2 border-primary/60 bg-primary/20 px-3 py-1 font-mono text-xs font-bold">
        <span>{title}</span><span className="tracking-widest">_ □ X</span>
      </div>
      <div className="p-4">{children}</div>
    </div>
  );
}

function Output({ o }: { o: StudyOutput }) {
  switch (o.kind) {
    case "audio": return <Audio text={o.summary} />;
    case "video": return <div className="space-y-3"><Audio text={o.summary} /><Win title="pontos-chave.txt"><ol className="space-y-1">{o.key_points?.map((k, i) => <li key={i}><b className="mr-2 font-mono text-primary">{String(i + 1).padStart(2, "0")}</b>{k}</li>)}</ol></Win></div>;
    case "report": return <Report o={o} />;
    case "quiz": return <Quiz o={o} />;
    case "table": return <DataTable o={o} />;
    case "slides": return <Slides o={o} />;
    case "mindmap": return <MindMap root={o.root} />;
    case "flashcards": return <Flashcards cards={o.cards} />;
    case "infographic": return <Infographic o={o} />;
  }
}

function Audio({ text }: { text: string }) {
  const sentences = text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];
  const [cur, setCur] = useState(-1);
  const [rate, setRate] = useState(1);
  const stopRef = useRef(false);
  useEffect(() => () => { stopRef.current = true; window.speechSynthesis?.cancel(); }, []);
  const playFrom = (start: number) => {
    if (!("speechSynthesis" in window)) return toast.error("Seu navegador não tem leitura em voz alta.");
    speechSynthesis.cancel(); stopRef.current = false;
    const v = speechSynthesis.getVoices().find((x) => x.lang.startsWith("pt"));
    const speak = (i: number) => {
      if (stopRef.current || i >= sentences.length) { setCur(-1); return; }
      const u = new SpeechSynthesisUtterance(sentences[i]);
      u.lang = "pt-BR"; u.rate = rate; if (v) u.voice = v;
      u.onend = () => speak(i + 1);
      setCur(i); speechSynthesis.speak(u);
    };
    speak(start);
  };
  const stop = () => { stopRef.current = true; speechSynthesis.cancel(); setCur(-1); };
  return (
    <Win title="rádio-estudo.exe">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <button onClick={() => (cur >= 0 ? stop() : playFrom(0))} className="inline-flex items-center gap-2 rounded-lg border border-primary px-4 py-2 font-semibold text-primary">
          {cur >= 0 ? <><Square className="h-4 w-4" /> Parar</> : <><Play className="h-4 w-4" /> Ouvir resumo</>}
        </button>
        <div className="flex items-end gap-0.5" aria-hidden>{Array.from({ length: 16 }).map((_, i) => <span key={i} className={`w-1 rounded bg-primary ${cur >= 0 ? "animate-pulse" : ""}`} style={{ height: cur >= 0 ? 6 + ((i * 7) % 18) : 4, animationDelay: `${i * 60}ms` }} />)}</div>
        <label className="ml-auto flex items-center gap-2 text-xs">Velocidade
          <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className="rounded border border-border bg-input px-2 py-1">
            {[0.75, 1, 1.25, 1.5, 2].map((r) => <option key={r} value={r}>{r}x</option>)}
          </select>
        </label>
      </div>
      <p className="leading-relaxed">
        {sentences.map((s, i) => (
          <span key={i} onClick={() => playFrom(i)} title="Ouvir a partir daqui" className={`cursor-pointer rounded px-0.5 ${i === cur ? "bg-warning/40" : "hover:bg-muted"}`}>{s} </span>
        ))}
      </p>
    </Win>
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
      <div className="rounded-lg border border-border p-5" style={{ backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)", backgroundSize: "24px 24px" }}>
        <div className="mb-4 inline-block border-2 border-primary bg-background px-4 py-2 font-mono text-sm font-bold uppercase">{o.title}</div>
        <div className="grid gap-3 md:grid-cols-2">
          {o.sections.map((s, i) => (
            <div key={i} className="rounded-md border border-border bg-background/95 p-4 shadow-sm" style={{ clipPath: "polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%)" }}>
              <h4 className="text-base font-bold text-primary">{s.heading}</h4>
              <p className="mt-1 whitespace-pre-line leading-relaxed text-foreground/90">{s.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Quiz({ o }: { o: Extract<StudyOutput, { kind: "quiz" }> }) {
  const [picks, setPicks] = useState<Record<number, number>>({});
  const answered = Object.keys(picks).length;
  const score = o.questions.filter((q, i) => picks[i] === q.correct_index).length;
  const pct = Math.round((answered / o.questions.length) * 100);
  const blocks = Math.round(pct / 10);
  return (
    <div className="space-y-5">
      <p className="font-mono text-sm">[{"█".repeat(blocks)}{"░".repeat(10 - blocks)}] {pct}% concluído</p>
      {o.questions.map((q, i) => (
        <Win key={i} title={`questão_${i + 1}.exe`}>
          <p className="mb-3 font-semibold">{q.question}</p>
          <div className="space-y-1.5">{q.options.map((op, j) => {
            const done = picks[i] !== undefined;
            const right = done && j === q.correct_index, wrong = done && picks[i] === j && !right;
            const cls = !done ? "border-border hover:border-primary hover:bg-primary/10" : right ? "border-success bg-success/15" : wrong ? "border-destructive bg-destructive/15" : "border-border opacity-60";
            return <button key={j} disabled={done} onClick={() => setPicks({ ...picks, [i]: j })} className={`block w-full rounded-lg border-2 p-3 text-left text-sm font-medium ${cls}`}>
              <span className="mr-2 font-mono">{right ? "[✓]" : wrong ? "[X]" : `[${String.fromCharCode(65 + j)}]`}</span>{op}</button>;
          })}</div>
          {picks[i] !== undefined && <div className="mt-3 rounded-md border-l-4 border-primary bg-muted/40 p-3 text-sm">{q.explanation}</div>}
        </Win>
      ))}
      <p className="font-bold">Acertos: {score} de {o.questions.length}</p>
    </div>
  );
}

function cellIcon(c: string) {
  const t = c.toLowerCase();
  if (/^(sim|yes|✓|suporta|recomendado)/.test(t)) return <span className="font-mono font-bold text-success">[✓] </span>;
  if (/^(não|nao|no|✗|x$)/.test(t)) return <span className="font-mono font-bold text-destructive">[X] </span>;
  if (/^(depende|parcial|atenção)/.test(t)) return <span className="font-mono font-bold text-warning">[!] </span>;
  return null;
}

function DataTable({ o }: { o: Extract<StudyOutput, { kind: "table" }> }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<{ c: number; asc: boolean } | null>(null);
  let rows = o.rows.filter((r) => r.join(" ").toLowerCase().includes(q.toLowerCase()));
  if (sort) rows = [...rows].sort((a, b) => (a[sort.c] ?? "").localeCompare(b[sort.c] ?? "", "pt", { numeric: true }) * (sort.asc ? 1 : -1));
  return (
    <div className="space-y-2">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar na tabela..." className="w-full rounded-lg border border-border bg-input px-3 py-2 text-sm sm:w-72" />
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr>{o.columns.map((c, i) => (
        <th key={i} onClick={() => setSort({ c: i, asc: sort?.c === i ? !sort.asc : true })} className="cursor-pointer border-b-2 border-primary bg-primary/15 p-2 text-left font-bold">{c} {sort?.c === i ? (sort.asc ? "▲" : "▼") : ""}</th>))}</tr></thead>
        <tbody>{rows.map((r, i) => <tr key={i} title={r.join(" · ")} className="odd:bg-muted/30 hover:bg-primary/10">{r.map((c, j) => (
          <td key={j} className="border-b border-border/50 p-2">{j === 0 ? <span className="rounded-full border border-primary/50 bg-primary/10 px-2 py-0.5 text-xs font-semibold">{c}</span> : <>{cellIcon(c)}{c}</>}</td>))}</tr>)}</tbody></table></div>
    </div>
  );
}

function Slides({ o }: { o: Extract<StudyOutput, { kind: "slides" }> }) {
  const [i, setI] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const n = o.slides.length, s = o.slides[i];
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest("input,textarea,select")) return;
      if (e.key === "ArrowRight") setI((x) => Math.min(n - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", h); return () => window.removeEventListener("keydown", h);
  }, [n]);
  return (
    <div ref={box} className="bg-card">
      <Win title={`slide_${i + 1}_de_${n}.ppt`} className="aspect-video">
        <div className="flex h-full flex-col justify-center p-4 sm:p-8">
          <h4 className="mb-6 text-2xl font-extrabold text-primary sm:text-3xl">{s.title}</h4>
          <div className="grid gap-2 sm:grid-cols-2">{s.bullets.map((b, k) => <div key={k} className="rounded-md border border-border bg-muted/40 p-3 font-semibold">{b}</div>)}</div>
        </div>
      </Win>
      <div className="mt-3 flex items-center justify-center gap-4">
        <button onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} className="rounded-lg border border-border p-2 disabled:opacity-40" aria-label="Anterior"><ChevronLeft /></button>
        <span className="text-sm">{i + 1} / {n} · use as setas do teclado</span>
        <button onClick={() => setI(Math.min(n - 1, i + 1))} disabled={i === n - 1} className="rounded-lg border border-border p-2 disabled:opacity-40" aria-label="Próximo"><ChevronRight /></button>
        <button onClick={() => box.current?.requestFullscreen?.()} className="rounded-lg border border-border p-2" aria-label="Tela cheia"><Maximize2 className="h-5 w-5" /></button>
      </div>
    </div>
  );
}

/* ---------- Mapa mental expansível: 1 clique abre/fecha, 2 cliques mostra o flashcard ---------- */
function MindMap({ root }: { root: MindNode }) {
  const [card, setCard] = useState<MindNode | null>(null);
  return (
    <div>
      <p className="mb-3 text-xs text-muted-foreground">Um clique abre ou fecha os subtópicos · dois cliques mostram a explicação rápida.</p>
      <div className="overflow-x-auto pb-2"><MindBranch n={root} depth={0} onCard={setCard} /></div>
      {card && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-background/70 p-4 backdrop-blur-sm" onClick={() => setCard(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
            <Win title="flashcard.txt">
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-lg font-bold text-primary">{card.label}</h4>
                <button onClick={() => setCard(null)} aria-label="Fechar" className="rounded p-1 hover:bg-muted"><X className="h-4 w-4" /></button>
              </div>
              <p className="mt-3 leading-relaxed">{card.explain || "Sem explicação para este tópico. Gere o mapa de novo para receber as explicações."}</p>
            </Win>
          </div>
        </div>
      )}
    </div>
  );
}

function MindBranch({ n, depth, onCard }: { n: MindNode; depth: number; onCard: (n: MindNode) => void }) {
  const [open, setOpen] = useState(depth === 0);
  const timer = useRef<number | undefined>(undefined);
  const has = !!n.children?.length;
  const click = () => { window.clearTimeout(timer.current); timer.current = window.setTimeout(() => has && setOpen((o) => !o), 220); };
  const dbl = () => { window.clearTimeout(timer.current); onCard(n); };
  return (
    <div className="flex items-center gap-4">
      <button onClick={click} onDoubleClick={dbl}
        className={`flex shrink-0 select-none items-center gap-2 rounded-lg border-2 px-3 py-2 text-left text-sm transition hover:scale-105 ${depth === 0 ? "border-primary bg-primary font-bold text-primary-foreground" : depth === 1 ? "border-primary/70 bg-primary/15 font-semibold" : "border-border bg-background"}`}>
        {has && (open ? <Minus className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />)}{n.label}
      </button>
      {has && open && (
        <div className="animate-in fade-in slide-in-from-left-2 space-y-2 border-l-2 border-primary/40 pl-4">
          {n.children!.map((c, i) => <MindBranch key={i} n={c} depth={depth + 1} onCard={onCard} />)}
        </div>
      )}
    </div>
  );
}

function Flashcards({ cards }: { cards: { front: string; back: string }[] }) {
  // Repetição espaçada simples: "Errei" volta logo, "Difícil" volta mais à frente, "Fácil" sai da fila.
  const [queue, setQueue] = useState(() => cards.map((_, i) => i));
  const [flip, setFlip] = useState(false);
  const rate = (r: "bad" | "hard" | "easy") => {
    setFlip(false);
    setQueue(([h, ...rest]) => r === "easy" ? rest : r === "bad" ? [...rest.slice(0, 1), h, ...rest.slice(1)] : [...rest.slice(0, 4), h, ...rest.slice(4)]);
  };
  if (!queue.length) return <div className="space-y-3 text-center"><p className="font-bold">Você revisou todos os cartões! 🎉</p><button onClick={() => setQueue(cards.map((_, i) => i))} className="rounded-lg border border-primary px-4 py-2 font-semibold text-primary">Revisar de novo</button></div>;
  const c = cards[queue[0]];
  return (
    <div className="mx-auto max-w-lg space-y-3">
      <p className="text-center text-xs text-muted-foreground">{queue.length} cartão(ões) na fila · toque no cartão para virar</p>
      <div className="h-60 [perspective:1000px]">
        <button onClick={() => setFlip(!flip)} className="relative h-full w-full transition-transform duration-500 [transform-style:preserve-3d]" style={{ transform: flip ? "rotateY(180deg)" : "none" }}>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-border bg-background p-6 [backface-visibility:hidden]" style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, var(--color-border) 27px 28px)" }}>
            <span className="text-4xl font-black text-primary">?</span><span className="text-lg font-semibold">{c.front}</span>
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-primary bg-primary/15 p-6 [backface-visibility:hidden] [transform:rotateY(180deg)]">
            <span className="text-xs uppercase text-muted-foreground">Resposta</span><span className="text-base font-medium">{c.back}</span>
          </div>
        </button>
      </div>
      {flip && (
        <div className="grid grid-cols-3 gap-2">
          <button onClick={() => rate("bad")} className="rounded-lg border-2 border-destructive p-2 text-sm font-semibold text-destructive">Errei</button>
          <button onClick={() => rate("hard")} className="rounded-lg border-2 border-warning p-2 text-sm font-semibold text-warning">Difícil</button>
          <button onClick={() => rate("easy")} className="rounded-lg border-2 border-success p-2 text-sm font-semibold text-success">Fácil</button>
        </div>
      )}
    </div>
  );
}

function Infographic({ o }: { o: Extract<StudyOutput, { kind: "infographic" }> }) {
  return (
    <div className="space-y-6">
      {!!o.steps?.length && (
        <div className="space-y-1">
          {o.steps.map((s, i) => (
            <div key={i}>
              <div className="grid grid-cols-[auto_1fr] items-center gap-4 rounded-lg border border-border bg-muted/30 p-4">
                <span className="min-w-24 text-center text-3xl font-black text-primary sm:text-4xl">{s.stat}</span>
                <div><h4 className="font-extrabold uppercase tracking-tight">{s.label}</h4><p className="text-sm text-muted-foreground">{s.text}</p></div>
              </div>
              {i < o.steps!.length - 1 && <ArrowDown className="mx-auto my-1 h-5 w-5 text-primary" />}
            </div>
          ))}
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">{o.highlights.map((h, i) => <div key={i} className="rounded-lg border border-primary/40 bg-primary/10 p-3 text-sm"><b className="mr-2 text-primary">{i + 1}</b>{h}</div>)}</div>
        <div className="h-72"><ResponsiveContainer><BarChart data={o.metrics} layout="vertical" margin={{ left: 40 }}>
          <XAxis type="number" domain={[0, 100]} stroke="var(--color-muted-foreground)" /><YAxis type="category" dataKey="label" width={110} stroke="var(--color-muted-foreground)" fontSize={12} />
          <Tooltip contentStyle={{ background: "var(--color-card)", border: "1px solid var(--color-border)" }} /><Bar dataKey="value" fill="var(--color-primary)" radius={4} />
        </BarChart></ResponsiveContainer></div>
      </div>
    </div>
  );
}
