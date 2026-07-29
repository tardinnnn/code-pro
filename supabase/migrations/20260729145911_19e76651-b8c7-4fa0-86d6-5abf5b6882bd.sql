CREATE OR REPLACE FUNCTION public.plan_limit(_plan text, _feature text)
RETURNS integer
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT CASE _plan
    WHEN 'premium' THEN NULL::integer
    WHEN 'pro' THEN CASE _feature
      WHEN 'analysis' THEN 100
      WHEN 'questions' THEN 60
      WHEN 'research' THEN 60
      WHEN 'git_doctor' THEN 60
      WHEN 'quiz' THEN 60
      ELSE 60 END
    ELSE CASE _feature
      WHEN 'analysis' THEN 20
      WHEN 'questions' THEN 15
      WHEN 'research' THEN 15
      WHEN 'git_doctor' THEN 15
      WHEN 'quiz' THEN 15
      ELSE 15 END
  END;
$$;
REVOKE ALL ON FUNCTION public.plan_limit(text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.plan_limit(text, text) TO service_role;