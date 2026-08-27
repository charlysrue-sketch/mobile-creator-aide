REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO service_role;

REVOKE EXECUTE ON FUNCTION public.admin_analytics_overview(date, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_analytics_daily(date, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_analytics_features(date, date) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_analytics_retention() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.admin_analytics_funnel() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.admin_analytics_overview(date, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_analytics_daily(date, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_analytics_features(date, date) TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_analytics_retention() TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_analytics_funnel() TO service_role;

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;