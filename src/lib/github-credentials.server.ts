import { encryptSecret, decryptSecret } from "./token-crypto.server";

export type GithubCredential = {
  token: string;
  username: string | null;
  scopes: string[];
  last4: string | null;
  connected_at: string;
  last_used_at: string | null;
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export async function saveCredential(
  userId: string,
  token: string,
  username: string,
  scopes: string[],
) {
  const db = await admin();
  const { error } = await db.from("github_credentials").upsert(
    {
      user_id: userId,
      token_ciphertext: encryptSecret(token),
      github_username: username,
      scopes,
      token_last4: token.slice(-4),
      connected_at: new Date().toISOString(),
      last_used_at: null,
    },
    { onConflict: "user_id" },
  );
  if (error) throw new Error("Não foi possível salvar a credencial com segurança.");
}

export async function readCredential(userId: string): Promise<GithubCredential | null> {
  const db = await admin();
  const { data, error } = await db
    .from("github_credentials")
    .select("token_ciphertext, github_username, scopes, token_last4, connected_at, last_used_at")
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return {
    token: decryptSecret(data.token_ciphertext),
    username: data.github_username,
    scopes: data.scopes ?? [],
    last4: data.token_last4,
    connected_at: data.connected_at,
    last_used_at: data.last_used_at,
  };
}

/** Metadados sem o token — seguro para enviar ao navegador. */
export async function readCredentialMeta(userId: string) {
  const cred = await readCredential(userId);
  if (!cred) return null;
  const { token: _token, ...meta } = cred;
  return meta;
}

export async function touchCredential(userId: string) {
  const db = await admin();
  await db
    .from("github_credentials")
    .update({ last_used_at: new Date().toISOString() })
    .eq("user_id", userId);
}

export async function deleteCredential(userId: string) {
  const db = await admin();
  await db.from("github_credentials").delete().eq("user_id", userId);
}
