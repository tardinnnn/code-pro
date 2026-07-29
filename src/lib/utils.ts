import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Comandos/erros que devem permanecer em minúsculo. */
const LOWERCASE_TOKENS = new Set([
  "git", "npm", "npx", "yarn", "pnpm", "bun", "node", "deno", "docker", "kubectl",
  "python", "pip", "php", "composer", "cd", "ls", "rm", "mv", "cp", "sudo", "apt",
  "brew", "curl", "wget", "ssh", "make", "cargo", "go", "javac", "mysql", "psql",
  "fatal", "error", "warning", "err", "usr", "bin", "sh", "bash", "zsh",
]);

/**
 * Deixa o primeiro caractere em caixa alta para temas/assuntos,
 * preservando comandos, erros e trechos de código em minúsculo.
 */
export function capitalizeFirst(input: string): string {
  const text = input ?? "";
  if (!text) return text;

  const first = text[0];
  // Só mexe se começar com letra minúscula
  if (!/\p{Ll}/u.test(first)) return text;

  const firstToken = text.trim().split(/\s+/)[0] ?? "";
  const bare = firstToken.replace(/[.,;:!?)]+$/, "");

  // Comandos/erros conhecidos ficam intactos
  if (LOWERCASE_TOKENS.has(bare.toLowerCase())) return text;
  // Tokens com cara de código: caminhos, flags, chamadas, extensões, snake/kebab
  if (/[/\\@#$(){}[\]<>=|`"']/.test(bare)) return text;
  if (/^[a-z0-9]+([._-][a-z0-9]+)+$/.test(bare)) return text;

  return first.toUpperCase() + text.slice(1);
}

