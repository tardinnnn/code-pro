import { COMPATIBILITY, DEPTH_HINT, DEPTH_LABEL, MONOREPO_SUPPORT, type Depth } from "@/lib/compatibility";
import { Check, Minus, X } from "lucide-react";

const depthClass: Record<Depth, string> = {
  completo: "border-primary/50 bg-primary/10 text-primary",
  parcial: "border-border bg-secondary text-foreground",
  basico: "border-border bg-transparent text-muted-foreground",
};

const supportIcon = {
  sim: <Check className="h-4 w-4 text-primary" />,
  parcial: <Minus className="h-4 w-4 text-muted-foreground" />,
  nao: <X className="h-4 w-4 text-destructive" />,
};

export default function CompatibilityMatrix() {
  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-secondary/30 px-5 py-4">
          <h3 className="font-semibold">Matriz de compatibilidade por stack</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Versões, frameworks, gerenciadores de pacote e profundidade real da análise em cada linguagem.
          </p>
        </header>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3 font-medium">Stack</th>
                <th className="px-4 py-3 font-medium">Versões</th>
                <th className="px-4 py-3 font-medium">Frameworks</th>
                <th className="px-4 py-3 font-medium">Gerenciadores</th>
                <th className="px-4 py-3 font-medium">Profundidade</th>
                <th className="px-4 py-3 font-medium">Observações</th>
              </tr>
            </thead>
            <tbody>
              {COMPATIBILITY.map((row) => (
                <tr key={row.stack} className="border-b border-border/60 align-top last:border-0">
                  <td className="px-4 py-3 font-semibold text-foreground">{row.stack}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.versions}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.frameworks}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.managers}</td>
                  <td className="px-4 py-3">
                    <span
                      title={DEPTH_HINT[row.depth]}
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${depthClass[row.depth]}`}
                    >
                      {DEPTH_LABEL[row.depth]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <footer className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
          <strong className="text-foreground">Completo:</strong> {DEPTH_HINT.completo}{" "}
          <strong className="text-foreground">Parcial:</strong> {DEPTH_HINT.parcial}{" "}
          <strong className="text-foreground">Básico:</strong> {DEPTH_HINT.basico}
        </footer>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <header className="border-b border-border bg-secondary/30 px-5 py-4">
          <h3 className="font-semibold">Monorepos: o que está incluído</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Detalhamento de workspaces, dependências entre pacotes e configurações de build.
          </p>
        </header>
        <ul className="divide-y divide-border/60">
          {MONOREPO_SUPPORT.map((m) => (
            <li key={m.item} className="flex items-start gap-3 px-5 py-3 text-sm">
              <span className="mt-0.5 shrink-0">{supportIcon[m.supported]}</span>
              <span>
                <span className="font-semibold text-foreground">{m.item}</span>
                <span className="mt-0.5 block text-muted-foreground">{m.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
