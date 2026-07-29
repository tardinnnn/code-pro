"use client";
import Editor, { type OnChange, type OnMount, type Monaco } from "@monaco-editor/react";

// Dracula palette applied to Monaco so every editor matches the code blocks.
function defineDracula(monaco: Monaco) {
  monaco.editor.defineTheme("dracula", {
    base: "vs-dark",
    inherit: true,
    rules: [
      { token: "comment", foreground: "6272a4", fontStyle: "italic" },
      { token: "string", foreground: "f1fa8c" },
      { token: "number", foreground: "bd93f9" },
      { token: "constant", foreground: "bd93f9" },
      { token: "keyword", foreground: "ff79c6" },
      { token: "operator", foreground: "ff79c6" },
      { token: "delimiter", foreground: "f8f8f2" },
      { token: "type", foreground: "8be9fd", fontStyle: "italic" },
      { token: "identifier", foreground: "f8f8f2" },
      { token: "function", foreground: "50fa7b" },
      { token: "variable", foreground: "f8f8f2" },
      { token: "variable.parameter", foreground: "ffb86c", fontStyle: "italic" },
      { token: "tag", foreground: "ff79c6" },
      { token: "attribute.name", foreground: "50fa7b" },
      { token: "attribute.value", foreground: "f1fa8c" },
    ],
    colors: {
      "editor.background": "#282a36",
      "editor.foreground": "#f8f8f2",
      "editorLineNumber.foreground": "#44475a",
      "editorLineNumber.activeForeground": "#f8f8f2",
      "editor.lineHighlightBackground": "#44475a44",
      "editor.selectionBackground": "#44475a",
      "editorCursor.foreground": "#f8f8f0",
      "editorIndentGuide.background": "#3b3d4f",
      "editorWidget.background": "#21222c",
    },
  });
}

export default function CodeEditor({
  value,
  onChange,
  language = "javascript",
  height = "300px",
  readOnly = false,
}: {
  value: string;
  onChange: (v: string) => void;
  language?: string;
  height?: string;
  readOnly?: boolean;
}) {
  const handle: OnChange = (v) => onChange(v ?? "");
  const handleMount: OnMount = (_editor, monaco) => defineDracula(monaco);
  return (
    <div className="overflow-hidden">
      <Editor
        height={height}
        language={language}
        value={value}
        onChange={handle}
        theme="dracula"
        beforeMount={defineDracula}
        onMount={handleMount}
        options={{
          fontSize: 13,
          fontFamily: "JetBrains Mono, ui-monospace, monospace",
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          padding: { top: 12, bottom: 12 },
          tabSize: 2,
          readOnly,
        }}
      />
    </div>
  );
}
