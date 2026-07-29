import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Escopos mínimos necessários para criar repositório e enviar arquivos. */
export const REQUIRED_SCOPES = ["repo"] as const;

async function ghFetch(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = data?.message ?? res.statusText;
    throw new Error(`GitHub ${res.status}: ${msg}`);
  }
  return { data, scopes: (res.headers.get("x-oauth-scopes") ?? "").split(",").map((s) => s.trim()).filter(Boolean) };
}

const SaveTokenInput = z.object({ token: z.string().min(20).max(300) });

export const saveGithubToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => SaveTokenInput.parse(i))
  .handler(async ({ data, context }) => {
    const { saveCredential } = await import("./github-credentials.server");
    // Valida o token e descobre exatamente quais permissões ele carrega.
    const { data: user, scopes } = await ghFetch(data.token, "/user");

    const missing = REQUIRED_SCOPES.filter((s) => !scopes.includes(s));
    if (scopes.length > 0 && missing.length > 0) {
      throw new Error(
        `Este token não possui o escopo obrigatório "${missing.join(", ")}". Gere um novo token com apenas esse escopo.`,
      );
    }

    await saveCredential(context.userId, data.token, user.login, scopes);
    await context.supabase.from("profiles").upsert({ id: context.userId, github_username: user.login });

    return { username: user.login as string, scopes };
  });

export const getGithubStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { readCredentialMeta } = await import("./github-credentials.server");
    const meta = await readCredentialMeta(context.userId);
    if (!meta) return { connected: false as const };
    return {
      connected: true as const,
      username: meta.username,
      scopes: meta.scopes,
      last4: meta.last4,
      connected_at: meta.connected_at,
      last_used_at: meta.last_used_at,
      extra_scopes: meta.scopes.filter((s) => !REQUIRED_SCOPES.includes(s as never)),
    };
  });

export const disconnectGithub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { deleteCredential } = await import("./github-credentials.server");
    await deleteCredential(context.userId);
    await context.supabase.from("profiles").update({ github_username: null }).eq("id", context.userId);
    return { ok: true };
  });

const PushInput = z.object({
  repo_name: z.string().regex(/^[a-zA-Z0-9_.-]+$/).min(1).max(80),
  description: z.string().max(300).optional(),
  private: z.boolean().default(false),
  license: z.enum(["mit", "apache-2.0", "gpl-3.0", "unlicense", "none"]).default("mit"),
  files: z.array(z.object({ path: z.string().min(1).max(300), content: z.string() })).min(1).max(300),
  commit_message: z.string().min(1).max(200).default("feat: primeiro commit via Arsenal Tech"),
});

async function gh(token: string, path: string, init?: RequestInit) {
  const { data } = await ghFetch(token, path, init);
  return data;
}

async function getToken(userId: string): Promise<string> {
  const { readCredential, touchCredential } = await import("./github-credentials.server");
  const cred = await readCredential(userId);
  if (!cred) throw new Error("Conecte seu GitHub primeiro (aba GitHub → colar Token PAT).");
  await touchCredential(userId);
  return cred.token;
}


export const createRepoAndPush = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => PushInput.parse(i))
  .handler(async ({ data, context }) => {
    const { getPlan } = await import("./billing.server");
    const plan = await getPlan(context.userId);
    if (plan === "free") {
      throw new Error(
        "LIMITE_ATINGIDO: publicar no GitHub está disponível nos planos Pro e Premium. Faça upgrade em /planos.",
      );
    }
    const token = await getToken(context.userId);
    const user = await gh(token, "/user");


    // Create repo
    const repo = await gh(token, "/user/repos", {
      method: "POST",
      body: JSON.stringify({
        name: data.repo_name,
        description: data.description,
        private: data.private,
        auto_init: true,
        license_template: data.license === "none" ? undefined : data.license,
      }),
    });

    const owner: string = user.login;
    const repoName: string = repo.name;

    // Get default branch head
    const branch = repo.default_branch as string;
    const refData = await gh(token, `/repos/${owner}/${repoName}/git/ref/heads/${branch}`);
    const baseCommitSha: string = refData.object.sha;
    const baseCommit = await gh(token, `/repos/${owner}/${repoName}/git/commits/${baseCommitSha}`);
    const baseTreeSha: string = baseCommit.tree.sha;

    // Create blobs
    const treeItems: Array<{ path: string; mode: "100644"; type: "blob"; sha: string }> = [];
    for (const f of data.files) {
      const blob = await gh(token, `/repos/${owner}/${repoName}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: Buffer.from(f.content, "utf8").toString("base64"), encoding: "base64" }),
      });
      treeItems.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
    }

    const newTree = await gh(token, `/repos/${owner}/${repoName}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    const newCommit = await gh(token, `/repos/${owner}/${repoName}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message: data.commit_message, tree: newTree.sha, parents: [baseCommitSha] }),
    });

    await gh(token, `/repos/${owner}/${repoName}/git/refs/heads/${branch}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: newCommit.sha, force: false }),
    });

    return { url: repo.html_url as string, full_name: repo.full_name as string, branch };
  });

const DocsInput = z.object({
  project_name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  code_samples: z.array(z.object({ path: z.string(), content: z.string() })).max(20).default([]),
});

export const generateReadme = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => DocsInput.parse(i))
  .handler(async ({ data }): Promise<{ readme: string; gitignore: string; license_recommendation: { license: string; why: string } }> => {
    const { callAIJson } = await import("./ai-gateway.server");
    const sample = data.code_samples.slice(0, 10).map((f) => `--- ${f.path} ---\n${f.content.slice(0, 3000)}`).join("\n\n");
    const out = await callAIJson<{ readme: string; gitignore: string; license_recommendation: { license: string; why: string } }>([
      { role: "system", content: "Você gera documentação profissional em português BR. Retorne JSON." },
      {
        role: "user",
        content: `Projeto: ${data.project_name}
Descrição: ${data.description ?? "(sem descrição)"}
Amostras de arquivos:
${sample}

Gere JSON:
{
  "readme": "Markdown completo (visão geral, tecnologias detectadas, como rodar, variáveis de ambiente necessárias, estrutura, licença)",
  "gitignore": "conteúdo apropriado para as tecnologias detectadas",
  "license_recommendation": {"license":"MIT|Apache-2.0|GPL-3.0|Unlicense","why":"por quê em 1-2 frases"}
}`,
      },
    ]);
    return out;
  });
