import { createServerFn } from "@tanstack/react-start";

// Uso pessoal: entra automaticamente numa conta fixa (sem tela de login).
const PERSONAL_EMAIL = "pessoal@arsenal.tech";

export const getPersonalLoginToken = createServerFn({ method: "POST" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.auth.admin.generateLink({
    type: "magiclink",
    email: PERSONAL_EMAIL,
  });
  if (error) {
    // Usuário ainda não existe: cria e tenta de novo.
    await supabaseAdmin.auth.admin.createUser({
      email: PERSONAL_EMAIL,
      email_confirm: true,
      user_metadata: { display_name: "Pessoal" },
    });
    const retry = await supabaseAdmin.auth.admin.generateLink({ type: "magiclink", email: PERSONAL_EMAIL });
    if (retry.error) throw new Error(retry.error.message);
    return { token_hash: retry.data.properties.hashed_token };
  }
  return { token_hash: data.properties.hashed_token };
});
