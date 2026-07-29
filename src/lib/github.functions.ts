import { createHash } from "crypto";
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
  return {
    data,
    scopes: (res.headers.get("x-oauth-scopes") ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  };
}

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

async function assertPlanAllowsGithub(userId: string) {
  const { getPlan } = await import("./billing.server");
  const plan = await getPlan(userId);
  if (plan === "free") {
    throw new Error(
      "LIMITE_ATINGIDO: publicar no GitHub está disponível nos planos Pro e Premium. Faça upgrade em /planos.",
    );
  }
  return plan;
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

const RepoInfoInput = z.object({
  owner: z.string().min(1).max(39),
  repo: z.string().regex(/^[a-zA-Z0-9_.-]+$/).min(1).max(80),
});

export const getRepoInfo = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => RepoInfoInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertPlanAllowsGithub(context.userId);
    const token = await getToken(context.userId);
    try {
      const repo = await gh(token, `/repos/${data.owner}/${data.repo}`);
      return {
        exists: true,
        owner: repo.owner.login as string,
        repo: repo.name as string,
        default_branch: repo.default_branch as string,
        private: repo.private as boolean,
        html_url: repo.html_url as string,
        permissions: repo.permissions as Record<string, boolean>,
      };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      if (msg.includes("404") || msg.includes("Not Found")) {
        return { exists: false as const, owner: data.owner, repo: data.repo };
      }
      throw e;
    }
  });

const RepoRefInput = z.object({
  owner: z.string().min(1).max(39),
  repo: z.string().regex(/^[a-zA-Z0-9_.-]+$/).min(1).max(80),
});

/** Lista as branches do repositório para escolher o alvo da publicação. */
export const listRepoBranches = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => RepoRefInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertPlanAllowsGithub(context.userId);
    const token = await getToken(context.userId);
    const repo = await gh(token, `/repos/${data.owner}/${data.repo}`);
    const branches = await gh(token, `/repos/${data.owner}/${data.repo}/branches?per_page=100`);
    return {
      default_branch: repo.default_branch as string,
      branches: (branches as Array<{ name: string; protected: boolean }>).map((b) => ({
        name: b.name,
        protected: b.protected,
      })),
    };
  });

const CommitsInput = RepoRefInput.extend({ branch: z.string().min(1).max(255) });

/** Histórico recente da branch alvo — mostra que o fluxo continua após o 1º commit. */
export const listRepoCommits = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => CommitsInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertPlanAllowsGithub(context.userId);
    const token = await getToken(context.userId);
    const commits = await gh(
      token,
      `/repos/${data.owner}/${data.repo}/commits?sha=${encodeURIComponent(data.branch)}&per_page=10`,
    );
    return (commits as Array<Record<string, never>>).map((c: never) => {
      const commit = c as unknown as {
        sha: string;
        html_url: string;
        commit: { message: string; author: { name: string; date: string } };
        author?: { login?: string };
      };
      return {
        sha: commit.sha,
        short_sha: commit.sha.slice(0, 7),
        message: commit.commit.message.split("\n")[0],
        author: commit.author?.login ?? commit.commit.author.name,
        date: commit.commit.author.date,
        url: commit.html_url,
      };
    });
  });

/** Calcula o SHA de blob do Git para comparar com a árvore existente sem baixar conteúdo. */

function gitBlobSha(content: string): string {
  const length = Buffer.byteLength(content, "utf8");
  const header = Buffer.from(`blob ${length}\0`, "utf8");
  const body = Buffer.from(content, "utf8");
  return createHash("sha1").update(Buffer.concat([header, body])).digest("hex");
}

const PreviewDiffInput = z.object({
  owner: z.string().min(1).max(39),
  repo: z.string().regex(/^[a-zA-Z0-9_.-]+$/).min(1).max(80),
  branch: z.string().min(1).max(255),
  files: z.array(z.object({ path: z.string().min(1).max(300), content: z.string() })).min(1).max(300),
});

export const previewPublishDiff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => PreviewDiffInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertPlanAllowsGithub(context.userId);
    const token = await getToken(context.userId);

    const repo = await gh(token, `/repos/${data.owner}/${data.repo}`);
    const branch = data.branch || (repo.default_branch as string);
    const refData = await gh(token, `/repos/${data.owner}/${data.repo}/git/ref/heads/${branch}`);
    const baseCommit = await gh(token, `/repos/${data.owner}/${data.repo}/git/commits/${refData.object.sha}`);
    const tree = await gh(token, `/repos/${data.owner}/${data.repo}/git/trees/${baseCommit.tree.sha}?recursive=1`);

    const existingFiles = new Map<string, { sha: string; size: number }>();
    for (const item of tree.tree) {
      if (item.type === "blob") {
        existingFiles.set(item.path, { sha: item.sha, size: item.size });
      }
    }

    const changes: Array<{
      path: string;
      status: "added" | "modified" | "unchanged";
      size: number;
      old_sha?: string;
      new_sha?: string;
    }> = [];

    for (const f of data.files) {
      const existing = existingFiles.get(f.path);
      const newSha = gitBlobSha(f.content);
      const size = Buffer.byteLength(f.content, "utf8");
      if (!existing) {
        changes.push({ path: f.path, status: "added", size, new_sha: newSha });
      } else if (existing.sha !== newSha) {
        changes.push({
          path: f.path,
          status: "modified",
          size,
          old_sha: existing.sha,
          new_sha: newSha,
        });
      } else {
        changes.push({ path: f.path, status: "unchanged", size, old_sha: existing.sha, new_sha: newSha });
      }
    }

    return {
      owner: data.owner,
      repo: data.repo,
      branch,
      base_commit: refData.object.sha as string,
      base_commit_message: (baseCommit.message as string) ?? "",
      changes,
      will_overwrite: changes.filter((c) => c.status === "modified").length,
    };
  });

const PublishInput = z.object({
  mode: z.enum(["new_repo", "push_existing", "pull_request"]),
  owner: z.string().min(1).max(39),
  repo: z.string().regex(/^[a-zA-Z0-9_.-]+$/).min(1).max(80),
  description: z.string().max(300).optional(),
  private: z.boolean().default(false),
  license: z.enum(["mit", "apache-2.0", "gpl-3.0", "unlicense", "none"]).default("mit"),
  files: z.array(z.object({ path: z.string().min(1).max(300), content: z.string() })).min(1).max(300),
  commit_message: z.string().min(1).max(200).default("feat: primeiro commit via Arsenal Tech"),
  target_branch: z.string().max(255).default("main"),
  new_branch: z.string().max(255).optional(),
});

export const publishToRepo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => PublishInput.parse(i))
  .handler(async ({ data, context }) => {
    await assertPlanAllowsGithub(context.userId);
    const token = await getToken(context.userId);

    let owner: string;
    let repoName: string;
    let branch: string;
    let baseCommitSha: string;
    let baseTreeSha: string;

    if (data.mode === "new_repo") {
      const user = await gh(token, "/user");
      owner = user.login as string;

      const repo = await gh(token, "/user/repos", {
        method: "POST",
        body: JSON.stringify({
          name: data.repo,
          description: data.description,
          private: data.private,
          auto_init: true,
          license_template: data.license === "none" ? undefined : data.license,
        }),
      });

      repoName = repo.name as string;
      branch = repo.default_branch as string;
      const refData = await gh(token, `/repos/${owner}/${repoName}/git/ref/heads/${branch}`);
      baseCommitSha = refData.object.sha as string;
      const baseCommit = await gh(token, `/repos/${owner}/${repoName}/git/commits/${baseCommitSha}`);
      baseTreeSha = baseCommit.tree.sha as string;
    } else {
      owner = data.owner;
      repoName = data.repo;
      const repo = await gh(token, `/repos/${owner}/${repoName}`);
      branch = data.target_branch || (repo.default_branch as string);
      const refData = await gh(token, `/repos/${owner}/${repoName}/git/ref/heads/${branch}`);
      baseCommitSha = refData.object.sha as string;
      const baseCommit = await gh(token, `/repos/${owner}/${repoName}/git/commits/${baseCommitSha}`);
      baseTreeSha = baseCommit.tree.sha as string;
    }

    // Create blobs
    const treeItems: Array<{ path: string; mode: "100644"; type: "blob"; sha: string }> = [];
    for (const f of data.files) {
      const blob = await gh(token, `/repos/${owner}/${repoName}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({
          content: Buffer.from(f.content, "utf8").toString("base64"),
          encoding: "base64",
        }),
      });
      treeItems.push({ path: f.path, mode: "100644", type: "blob", sha: blob.sha as string });
    }

    const newTree = await gh(token, `/repos/${owner}/${repoName}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }),
    });

    const newCommit = await gh(token, `/repos/${owner}/${repoName}/git/commits`, {
      method: "POST",
      body: JSON.stringify({
        message: data.commit_message,
        tree: newTree.sha as string,
        parents: [baseCommitSha],
      }),
    });

    const commitSha = newCommit.sha as string;

    if (data.mode === "pull_request") {
      const newBranch = data.new_branch || `arsenal-tech-update-${Date.now()}`;
      // Create branch pointing to the new commit
      await gh(token, `/repos/${owner}/${repoName}/git/refs`, {
        method: "POST",
        body: JSON.stringify({ ref: `refs/heads/${newBranch}`, sha: commitSha }),
      });
      // Open pull request
      const pr = await gh(token, `/repos/${owner}/${repoName}/pulls`, {
        method: "POST",
        body: JSON.stringify({
          title: data.commit_message,
          head: newBranch,
          base: branch,
          body: "Atualização enviada via Arsenal Tech.\n\nVocê pode revisar o diff, rodar CI e fazer merge quando quiser.",
        }),
      });
      return {
        url: pr.html_url as string,
        full_name: `${owner}/${repoName}`,
        branch: newBranch,
        target_branch: branch,
        pull_request_number: pr.number as number,
        commit_sha: commitSha,
        mode: data.mode,
      };
    }

    // Direct push (new_repo or push_existing)
    await gh(token, `/repos/${owner}/${repoName}/git/refs/heads/${branch}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commitSha, force: false }),
    });

    return {
      url:
        data.mode === "new_repo"
          ? (`https://github.com/${owner}/${repoName}` as string)
          : (`https://github.com/${owner}/${repoName}/commit/${commitSha}` as string),
      full_name: `${owner}/${repoName}`,
      branch,
      commit_sha: commitSha,
      mode: data.mode,
    };
  });


const DocsInput = z.object({
  project_name: z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  code_samples: z.array(z.object({ path: z.string(), content: z.string() })).max(20).default([]),
});

export const generateReadme = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => DocsInput.parse(i))
  .handler(
    async ({
      data,
    }): Promise<{
      readme: string;
      gitignore: string;
      license_recommendation: { license: string; why: string };
    }> => {
      const { callAIJson } = await import("./ai-gateway.server");
      const sample = data.code_samples
        .slice(0, 10)
        .map((f) => `--- ${f.path} ---\n${f.content.slice(0, 3000)}`)
        .join("\n\n");
      const out = await callAIJson<{
        readme: string;
        gitignore: string;
        license_recommendation: { license: string; why: string };
      }>([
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
    },
  );
