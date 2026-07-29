-- ============ subscriptions ============
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE,
  plan text NOT NULL DEFAULT 'pro',
  status text NOT NULL DEFAULT 'trialing',
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  billing_cycle text,
  provider text,
  provider_customer_id text,
  provider_subscription_id text,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT subscriptions_plan_check CHECK (plan IN ('free','pro','premium')),
  CONSTRAINT subscriptions_status_check CHECK (status IN ('trialing','active','canceled','expired','past_due'))
);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own subscription select" ON public.subscriptions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ usage_events ============
CREATE TABLE public.usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  feature text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.usage_events TO authenticated;
GRANT ALL ON public.usage_events TO service_role;

ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own usage select" ON public.usage_events
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE INDEX usage_events_user_feature_created_idx
  ON public.usage_events (user_id, feature, created_at DESC);

-- ============ plano vigente ============
CREATE OR REPLACE FUNCTION public.current_plan(_user_id uuid)
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE
    WHEN s.id IS NULL THEN 'free'
    WHEN s.status = 'trialing' AND s.trial_ends_at IS NOT NULL AND s.trial_ends_at > now() THEN s.plan
    WHEN s.status IN ('active','past_due') AND (s.current_period_end IS NULL OR s.current_period_end > now()) THEN s.plan
    WHEN s.status = 'canceled' AND s.current_period_end IS NOT NULL AND s.current_period_end > now() THEN s.plan
    ELSE 'free'
  END
  FROM (SELECT 1) dummy
  LEFT JOIN public.subscriptions s ON s.user_id = _user_id;
$$;

-- ============ limites por plano ============
-- retorna NULL quando ilimitado, -1 quando bloqueado
CREATE OR REPLACE FUNCTION public.plan_limit(_plan text, _feature text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE _plan
    WHEN 'premium' THEN NULL::integer
    WHEN 'pro' THEN CASE _feature
      WHEN 'analysis' THEN 150
      WHEN 'questions' THEN 100
      WHEN 'research' THEN 100
      WHEN 'git_doctor' THEN NULL::integer
      WHEN 'quiz' THEN 100
      ELSE 100 END
    ELSE CASE _feature
      WHEN 'analysis' THEN 15
      WHEN 'questions' THEN 10
      WHEN 'research' THEN 10
      WHEN 'git_doctor' THEN 10
      WHEN 'quiz' THEN 10
      ELSE 10 END
  END;
$$;

-- ============ contagem do período ============
CREATE OR REPLACE FUNCTION public.usage_period_start(_user_id uuid)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT date_trunc('month', now());
$$;

CREATE OR REPLACE FUNCTION public.feature_usage(_user_id uuid, _feature text)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(COUNT(*), 0)::integer
  FROM public.usage_events
  WHERE user_id = _user_id
    AND feature = _feature
    AND created_at >= public.usage_period_start(_user_id);
$$;

-- ============ consumo atômico ============
CREATE OR REPLACE FUNCTION public.check_and_consume(_user_id uuid, _feature text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan text;
  v_limit integer;
  v_used integer;
BEGIN
  v_plan := public.current_plan(_user_id);
  v_limit := public.plan_limit(v_plan, _feature);

  IF v_limit IS NULL THEN
    INSERT INTO public.usage_events (user_id, feature) VALUES (_user_id, _feature);
    RETURN jsonb_build_object('allowed', true, 'plan', v_plan, 'limit', null, 'used', null);
  END IF;

  SELECT COUNT(*) INTO v_used
  FROM public.usage_events
  WHERE user_id = _user_id AND feature = _feature
    AND created_at >= public.usage_period_start(_user_id);

  IF v_used >= v_limit THEN
    RETURN jsonb_build_object('allowed', false, 'plan', v_plan, 'limit', v_limit, 'used', v_used);
  END IF;

  INSERT INTO public.usage_events (user_id, feature) VALUES (_user_id, _feature);
  RETURN jsonb_build_object('allowed', true, 'plan', v_plan, 'limit', v_limit, 'used', v_used + 1);
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_consume(uuid, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_consume(uuid, text) TO service_role;

GRANT EXECUTE ON FUNCTION public.current_plan(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.feature_usage(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.plan_limit(text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.usage_period_start(uuid) TO authenticated, service_role;

-- ============ trial automático no cadastro ============
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.subscriptions (user_id, plan, status, trial_ends_at)
  VALUES (NEW.id, 'pro', 'trialing', now() + interval '7 days')
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- assinatura em trial para usuários já existentes
INSERT INTO public.subscriptions (user_id, plan, status, trial_ends_at)
SELECT id, 'pro', 'trialing', now() + interval '7 days' FROM auth.users
ON CONFLICT (user_id) DO NOTHING;