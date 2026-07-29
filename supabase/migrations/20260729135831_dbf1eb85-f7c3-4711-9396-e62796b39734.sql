CREATE TABLE IF NOT EXISTS public.github_credentials (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  token_ciphertext text NOT NULL,
  github_username text,
  scopes text[] NOT NULL DEFAULT '{}',
  token_last4 text,
  connected_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz
);

GRANT ALL ON public.github_credentials TO service_role;
ALTER TABLE public.github_credentials ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.profiles DROP COLUMN IF EXISTS github_token;