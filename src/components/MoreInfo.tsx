import { ChevronDown, Info } from "lucide-react";
import type { ReactNode } from "react";

/** Detalhes técnicos recolhidos por padrão, para manter a tela limpa. */
export function MoreInfo({ title = "Saiba mais", children }: { title?: string; children: ReactNode }) {
  return (
    <details className="group rounded-xl border border-border bg-card/60">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-5 py-3 text-sm font-medium text-muted-foreground hover:text-foreground">
        <Info className="h-4 w-4 text-primary" />
        {title}
        <ChevronDown className="ml-auto h-4 w-4 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-4 border-t border-border p-5">{children}</div>
    </details>
  );
}
