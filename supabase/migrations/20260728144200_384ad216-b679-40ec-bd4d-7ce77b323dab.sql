REVOKE ALL ON FUNCTION public.current_plan(uuid) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.feature_usage(uuid, text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.usage_period_start(uuid) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.plan_limit(text, text) FROM public, anon, authenticated;
REVOKE ALL ON FUNCTION public.check_and_consume(uuid, text) FROM public, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.current_plan(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.feature_usage(uuid, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.usage_period_start(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.plan_limit(text, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.check_and_consume(uuid, text) TO service_role;