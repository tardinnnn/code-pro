import { Link } from "@tanstack/react-router";
import { ArrowLeft, Zap } from "lucide-react";

interface PublicHeaderProps {
  right?: React.ReactNode;
  className?: string;
}

export function PublicHeader({ right, className = "" }: PublicHeaderProps) {
  return (
    <header className={`sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur ${className}`}>
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-primary/15 text-primary">
            <Zap className="h-4 w-4" />
          </div>
          <span className="font-mono text-base font-semibold">
            arsenal<span className="text-primary">.tech</span>
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {right}
          <Link
            to="/"
            aria-label="Voltar ao menu principal"
            className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm font-medium transition hover:border-primary/50 hover:bg-secondary"
          >
            <ArrowLeft className="h-4 w-4" />
            Menu principal
          </Link>
        </div>
      </div>
    </header>
  );
}
