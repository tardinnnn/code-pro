import { useSyncExternalStore } from "react";
import { toast } from "sonner";

let message: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export function showUpgrade(msg: string) {
  message = msg.replace("LIMITE_ATINGIDO: ", "");
  emit();
}

export function closeUpgrade() {
  message = null;
  emit();
}

export function useUpgradePrompt() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => message,
    () => null,
  );
}

/** Mostra o diálogo de upgrade quando for erro de cota; caso contrário, um toast. */
export function handleFeatureError(e: unknown, fallback = "Falha") {
  const msg = e instanceof Error ? e.message : fallback;
  if (msg.includes("LIMITE_ATINGIDO")) showUpgrade(msg);
  else toast.error(msg);
}
