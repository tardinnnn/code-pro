import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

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
  return data;
}

const SaveTokenInput = z.object({ token: z.string().min(20).max(300) });

export const saveGithubToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => SaveTokenInput.parse(i))
  .handler(async ({ data, context }) => {
    // Validate token by hitting /user
    const user = await ghFetch(data.token, "/user");
    await context.supabase.from("profiles").upsert({
      id: context.userId,
      github_token: data.token,
      github_username: user.login,
    });
    return { username: user.login as string, avatar_url: user.avatar_url as string };
  });

export const getGithubStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("profiles")
      .select("github_username, github_token")
      .eq("id", context.userId)
      .maybeSingle();
    return { connected: !!data?.github_token, username: data?.github_username ?? null };
  });

export const disconnectGithub = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await context.supabase
      .from("profiles")
      .update({ github_token: null, github_username: null })
      .eq("id", context.userId);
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

async function getToken(context: { supabase: { from: (t: string) => { select: (c: string) => { eq: (c: string, v: string) => { maybeSingle: () => Promise<{ data: { github_token: string | null } | null }> } } } }; userId: string }): Promise<string> {
  const { data } = await context.supabase.from("profiles").select("github_token").eq("id", context.userId).maybeSingle();
  const token = data?.github_token;
  if (!token) throw new Error("Conecte seu GitHub primeiro (aba GitHub → colar Token PAT).");
  return token;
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
    const token = await getToken(context as never);
    const user = await ghFetch(token, "/user");


    // Create repo
    const repo = await ghFetch(token, "/user/repos", {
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
    const refData = await ghFetch(token, `/repos/${owner}/${repoName}/git/ref/heads/${branch}`);
    const baseCommitSha: string = refData.object.sha;
    const baseCommit = await ghFetch(token, `/repos/${owner}/${repoName}/git/commits/${baseCommitSha}`);
    const baseTreeSha: string = baseCommit.tree.sha;

    // Create blobs
    const treeItems: Array<{ path: string; mode: "100644"; type: "blob"; sha: string }> = [];
    for (const f of data.files) {
      const blob = await ghFetch(token, `/repos/${owner}/${repoName}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: Buffer.from(f.content, "utf8").toString("base64"), encoding: "base64" }),
      });
      treeItems.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha });
    }

    const newTree = await ghFetch(token, `/repos/${owner}/${repoName}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    const newCommit = await ghFetch(token, `/repos/${owner}/${repoName}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message: data.commit_message, tree: newTree.sha, parents: [baseCommitSha] }),
    });

    await ghFetch(token, `/repos/${owner}/${repoName}/git/refs/heads/${branch}`, {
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
