import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const STUDY_KINDS = ["audio", "video", "report", "quiz", "table", "slides", "mindmap", "flashcards", "infographic"] as const;
export type StudyKind = (typeof STUDY_KINDS)[number];

export type MindNode = { label: string; explain?: string; children?: MindNode[] };
export type StudyOutput =
  | { kind: "audio"; title: string; summary: string }
  | { kind: "video"; title: string; summary: string; key_points: string[] }
  | { kind: "report"; title: string; sections: { heading: string; body: string }[] }
  | { kind: "quiz"; title: string; questions: { question: string; options: string[]; correct_index: number; explanation: string }[] }
  | { kind: "table"; title: string; columns: string[]; rows: string[][] }
  | { kind: "slides"; title: string; slides: { title: string; bullets: string[] }[] }
  | { kind: "mindmap"; title: string; root: MindNode }
  | { kind: "flashcards"; title: string; cards: { front: string; back: string }[] }
  | { kind: "infographic"; title: string; highlights: string[]; metrics: { label: string; value: number }[]; steps?: { stat: string; label: string; text: string }[] };

const SHAPES: Record<StudyKind, string> = {
  audio: '{"title":string,"summary":string (resumo falado, 150-250 palavras, frases curtas, sem markdown)}',
  video: '{"title":string,"summary":string (resumo do vídeo em 2-4 parágrafos),"key_points":string[] (5-8)}',
  report: '{"title":string,"sections":[{"heading":string,"body":string}] (5-7 seções: visão geral, conceitos, detalhes, exemplos, conclusão)}',
  quiz: '{"title":string,"questions":[{"question":string,"options":string[4],"correct_index":0-3,"explanation":string}] (8 questões)}',
  table: '{"title":string,"columns":string[] (3-5),"rows":string[][] (6-12 linhas, cada uma com o mesmo número de colunas)}',
  slides: '{"title":string,"slides":[{"title":string,"bullets":string[] (3-5)}] (6-10 slides)}',
  mindmap: '{"title":string,"root":{"label":string,"explain":string,"children":[{"label":string,"explain":string,"children":[{"label":string,"explain":string}]}]}} (4-6 ramos, 2-4 sub-itens cada; "explain" = explicação de fixação em 1-2 frases curtas e diretas)',
  flashcards: '{"title":string,"cards":[{"front":string (pergunta),"back":string (resposta curta)}] (10-14 cartões)}',
  infographic: '{"title":string,"highlights":string[] (4-6 frases curtas),"metrics":[{"label":string,"value":number 0-100}] (4-6, ex.: importância, dificuldade, frequência de uso),"steps":[{"stat":string (número/ano/sigla curta e impactante),"label":string (título curto),"text":string (1 frase)}] (4-6 etapas em sequência, do início ao fim do fluxo)}',
};

/** Extrai legendas públicas de um vídeo do YouTube (melhor esforço, sem chave). */
async function youtubeTranscript(url: string): Promise<string> {
  const id = url.match(/(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/)?.[1];
  if (!id) throw new Error("Link do YouTube inválido.");
  const html = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=pt`, { headers: { "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8" } })).text();
  const m = html.match(/"captionTracks":(\[.*?\])/);
  if (!m) throw new Error("Esse vídeo não tem legendas disponíveis. Cole a transcrição no campo de texto.");
  const tracks = JSON.parse(m[1]) as { baseUrl: string; languageCode: string }[];
  const t = tracks.find((x) => x.languageCode.startsWith("pt")) ?? tracks[0];
  const xml = await (await fetch(t.baseUrl.replace(/\\u0026/g, "&"))).text();
  const text = [...xml.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/g)]
    .map((x) => x[1].replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">"))
    .join(" ");
  if (!text.trim()) throw new Error("Não consegui ler as legendas. Cole a transcrição no campo de texto.");
  return text.slice(0, 40000);
}

export const generateStudyMaterial = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({
    kind: z.enum(STUDY_KINDS),
    text: z.string().max(60000).default(""),
    youtubeUrl: z.string().max(500).optional(),
  }).parse(d))
  .handler(async ({ data }): Promise<StudyOutput> => {
    const { callAIJson } = await import("./ai-gateway.server");
    let source = data.text.trim();
    if (data.kind === "video" && data.youtubeUrl?.trim() && !source) source = await youtubeTranscript(data.youtubeUrl.trim());
    if (!source) throw new Error("Cole um texto, código ou tema (ou um link do YouTube no Resumo em vídeo).");
    const out = await callAIJson<Omit<StudyOutput, "kind">>([
      { role: "system", content: `Você é um professor de tecnologia. Responda SOMENTE em JSON válido, em português do Brasil, com o formato: ${SHAPES[data.kind]}. Se o conteúdo for só um tema, explique o tema.` },
      { role: "user", content: source.slice(0, 40000) },
    ]);
    return { ...(out as object), kind: data.kind } as StudyOutput;
  });
