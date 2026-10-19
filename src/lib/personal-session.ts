import { supabase } from "@/integrations/supabase/client";
import { getPersonalLoginToken } from "./personal-session.functions";

let pending: Promise<void> | null = null;

/** Garante uma sessão ativa na conta pessoal, sem tela de login. */
export function ensurePersonalSession() {
  if (!pending) {
    pending = (async () => {
      const { data } = await supabase.auth.getSession();
      if (data.session) return;
      const { token_hash } = await getPersonalLoginToken();
      const { error } = await supabase.auth.verifyOtp({ token_hash, type: "magiclink" });
      if (error) throw error;
    })().finally(() => {
      pending = null;
    });
  }
  return pending;
}
