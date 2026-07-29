import { Link } from "@tanstack/react-router";
import { Sparkles, X } from "lucide-react";

export default function UpgradeDialog({
  open,
  onClose,
  message,
}: {
  open: boolean;
  onClose: () => void;
  message?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-background/80 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl">
        <button onClick={onClose} className="absolute right-4 top-4 text-muted-foreground hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary/15 text-primary">
          <Sparkles className="h-5 w-5" />
        </div>
        <h2 className="mt-4 text-xl font-bold">Limite do seu plano atingido</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {message?.replace("LIMITE_ATINGIDO: ", "") ?? "Você atingiu o limite mensal deste recurso."}
        </p>
        <div className="mt-6 flex gap-2">
          <Link
            to="/planos"
            onClick={onClose}
            className="flex-1 rounded-lg bg-primary px-4 py-2.5 text-center text-sm font-semibold text-primary-foreground hover:opacity-90"
          >
            Ver planos
          </Link>
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2.5 text-sm">
            Agora não
          </button>
        </div>
      </div>
    </div>
  );
}
