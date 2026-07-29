"use client";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { dracula } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Check, Copy } from "lucide-react";
import { useState } from "react";

type Props = {
  code: string;
  language?: string;
  filename?: string;
  showLineNumbers?: boolean;
};

// VSCode-like chrome with Dracula syntax colors.
export default function CodeBlock({ code, language = "text", filename, showLineNumbers = true }: Props) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="my-3 overflow-hidden rounded-lg border border-[#191a21] bg-[#282a36] shadow-lg">
      <div className="flex items-center justify-between border-b border-[#191a21] bg-[#21222c] px-3 py-1.5">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5555]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f1fa8c]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#50fa7b]" />
          </div>
          <span className="ml-2 font-mono text-[11px] text-[#6272a4]">
            {filename ?? language.toLowerCase()}
          </span>
        </div>
        <button
          onClick={copy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] text-[#6272a4] hover:bg-[#44475a] hover:text-[#f8f8f2]"
        >
          {copied ? <Check className="h-3 w-3 text-[#50fa7b]" /> : <Copy className="h-3 w-3" />}
          {copied ? "copiado" : "copiar"}
        </button>
      </div>
      <SyntaxHighlighter
        language={mapLang(language)}
        style={dracula}
        showLineNumbers={showLineNumbers}
        customStyle={{
          margin: 0,
          padding: "14px 12px",
          background: "#282a36",
          fontSize: 12.5,
          fontFamily: "JetBrains Mono, ui-monospace, monospace",
        }}
        lineNumberStyle={{ color: "#44475a", minWidth: "2em", paddingRight: "0.75em" }}
      >
        {code.replace(/\n$/, "")}
      </SyntaxHighlighter>
    </div>
  );
}

function mapLang(l: string): string {
  const s = l.toLowerCase().trim();
  const map: Record<string, string> = {
    js: "javascript",
    ts: "typescript",
    tsx: "tsx",
    jsx: "jsx",
    py: "python",
    rb: "ruby",
    sh: "bash",
    shell: "bash",
    zsh: "bash",
    yml: "yaml",
    md: "markdown",
    "c++": "cpp",
    "c#": "csharp",
  };
  return map[s] ?? s ?? "text";
}

// Markdown renderer wiring: pass as `components` to <ReactMarkdown>.
export const markdownCodeComponents = {
  code(props: React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }) {
    const { className, children } = props;
    const match = /language-(\w+)/.exec(className || "");
    const text = String(children ?? "").replace(/\n$/, "");
    if (!match && !text.includes("\n")) {
      return (
        <code className="rounded bg-[#282a36] px-1.5 py-0.5 font-mono text-[0.85em] text-[#f8f8f2] border border-[#191a21]">
          {children}
        </code>
      );
    }
    return <CodeBlock code={text} language={match?.[1] ?? "text"} />;
  },
  pre(props: React.HTMLAttributes<HTMLPreElement>) {
    return <>{props.children}</>;
  },
} as const;

