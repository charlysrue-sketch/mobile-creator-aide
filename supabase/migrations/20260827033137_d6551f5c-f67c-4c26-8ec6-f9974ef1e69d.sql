-- 1. ROLES
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'user');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'admin'::public.app_role FROM auth.users WHERE lower(email) = 'charlys_rue@hotmail.com'
ON CONFLICT (user_id, role) DO NOTHING;

-- 2. EVENTOS DE ANALYTICS
CREATE TABLE IF NOT EXISTS public.analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  event_name text NOT NULL,
  event_properties jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS analytics_events_user_id_idx ON public.analytics_events (user_id);
CREATE INDEX IF NOT EXISTS analytics_events_event_name_idx ON public.analytics_events (event_name);
CREATE INDEX IF NOT EXISTS analytics_events_created_at_idx ON public.analytics_events (created_at);
CREATE INDEX IF NOT EXISTS analytics_events_user_created_idx ON public.analytics_events (user_id, created_at);

GRANT SELECT, INSERT ON public.analytics_events TO authenticated;
GRANT ALL ON public.analytics_events TO service_role;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can insert their own events" ON public.analytics_events;
CREATE POLICY "Users can insert their own events" ON public.analytics_events
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can read events" ON public.analytics_events;
CREATE POLICY "Admins can read events" ON public.analytics_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- 3. FUNCIONES DE METRICAS (solo admin)
CREATE OR REPLACE FUNCTION public.admin_analytics_overview(p_from date, p_to date)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  span int;
  prev_from date;
  result jsonb;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  span := GREATEST((p_to - p_from) + 1, 1);
  prev_from := p_from - span;

  SELECT jsonb_build_object(
    'total_users', (SELECT count(*) FROM public.profiles),
    'total_users_prev', (SELECT count(*) FROM public.profiles WHERE created_at::date < p_from),
    'new_users_range', (SELECT count(*) FROM public.profiles WHERE created_at::date BETWEEN p_from AND p_to),
    'new_users_prev_range', (SELECT count(*) FROM public.profiles WHERE created_at::date BETWEEN prev_from AND (p_from - 1)),
    'new_users_today', (SELECT count(*) FROM public.profiles WHERE created_at::date = CURRENT_DATE),
    'new_users_7', (SELECT count(*) FROM public.profiles WHERE created_at::date > CURRENT_DATE - 7),
    'new_users_30', (SELECT count(*) FROM public.profiles WHERE created_at::date > CURRENT_DATE - 30),
    'new_users_prev_7', (SELECT count(*) FROM public.profiles WHERE created_at::date > CURRENT_DATE - 14 AND created_at::date <= CURRENT_DATE - 7),
    'new_users_prev_30', (SELECT count(*) FROM public.profiles WHERE created_at::date > CURRENT_DATE - 60 AND created_at::date <= CURRENT_DATE - 30),
    'dau', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at::date = CURRENT_DATE),
    'dau_prev', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at::date = CURRENT_DATE - 1),
    'wau', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at > now() - interval '7 days'),
    'wau_prev', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at > now() - interval '14 days' AND created_at <= now() - interval '7 days'),
    'mau', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at > now() - interval '30 days'),
    'mau_prev', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at > now() - interval '60 days' AND created_at <= now() - interval '30 days'),
    'total_events', (SELECT count(*) FROM public.analytics_events),
    'total_transactions', (SELECT count(*) FROM public.transactions),
    'transactions_today', (SELECT count(*) FROM public.transactions WHERE created_at::date = CURRENT_DATE),
    'transactions_7', (SELECT count(*) FROM public.transactions WHERE created_at > now() - interval '7 days'),
    'transactions_30', (SELECT count(*) FROM public.transactions WHERE created_at > now() - interval '30 days'),
    'transactions_prev_30', (SELECT count(*) FROM public.transactions WHERE created_at > now() - interval '60 days' AND created_at <= now() - interval '30 days'),
    'transactions_range', (SELECT count(*) FROM public.transactions WHERE created_at::date BETWEEN p_from AND p_to),
    'transactions_prev_range', (SELECT count(*) FROM public.transactions WHERE created_at::date BETWEEN prev_from AND (p_from - 1)),
    'users_with_transactions', (SELECT count(DISTINCT user_id) FROM public.transactions)
  ) INTO result;

  RETURN result;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_analytics_daily(p_from date, p_to date)
RETURNS TABLE (
  day date,
  dau bigint,
  new_users bigint,
  returning_users bigint,
  cumulative_users bigint,
  transactions bigint,
  income numeric,
  expense numeric
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  WITH days AS (SELECT generate_series(p_from, p_to, interval '1 day')::date AS d)
  SELECT
    days.d,
    COALESCE((SELECT count(DISTINCT e.user_id) FROM public.analytics_events e WHERE e.created_at::date = days.d), 0),
    COALESCE((SELECT count(*) FROM public.profiles p WHERE p.created_at::date = days.d), 0),
    COALESCE((SELECT count(DISTINCT e.user_id) FROM public.analytics_events e
              JOIN public.profiles p ON p.id = e.user_id
              WHERE e.created_at::date = days.d AND p.created_at::date < days.d), 0),
    COALESCE((SELECT count(*) FROM public.profiles p WHERE p.created_at::date <= days.d), 0),
    COALESCE((SELECT count(*) FROM public.transactions t WHERE t.created_at::date = days.d), 0),
    COALESCE((SELECT sum(t.amount) FROM public.transactions t WHERE t.created_at::date = days.d AND t.type = 'income'), 0),
    COALESCE((SELECT sum(t.amount) FROM public.transactions t WHERE t.created_at::date = days.d AND t.type = 'expense'), 0)
  FROM days ORDER BY days.d;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_analytics_features(p_from date, p_to date)
RETURNS TABLE (event_name text, users bigint, events bigint, pct_active numeric)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE active_total bigint;
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  SELECT count(DISTINCT e.user_id) INTO active_total
  FROM public.analytics_events e WHERE e.created_at::date BETWEEN p_from AND p_to;

  RETURN QUERY
  SELECT e.event_name,
         count(DISTINCT e.user_id) AS users,
         count(*) AS events,
         CASE WHEN active_total > 0
              THEN round((count(DISTINCT e.user_id)::numeric * 100) / active_total, 1)
              ELSE 0 END
  FROM public.analytics_events e
  WHERE e.created_at::date BETWEEN p_from AND p_to
  GROUP BY e.event_name
  ORDER BY users DESC, events DESC;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_analytics_retention()
RETURNS TABLE (cohort date, users bigint, d1 bigint, d7 bigint, d14 bigint, d30 bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  WITH cohorts AS (
    SELECT p.id, p.created_at::date AS c FROM public.profiles p
    WHERE p.created_at::date > CURRENT_DATE - 90
  )
  SELECT c.c,
    count(DISTINCT c.id),
    count(DISTINCT c.id) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.analytics_events e WHERE e.user_id = c.id AND e.created_at::date = c.c + 1)),
    count(DISTINCT c.id) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.analytics_events e WHERE e.user_id = c.id AND e.created_at::date BETWEEN c.c + 7 AND c.c + 13)),
    count(DISTINCT c.id) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.analytics_events e WHERE e.user_id = c.id AND e.created_at::date BETWEEN c.c + 14 AND c.c + 29)),
    count(DISTINCT c.id) FILTER (WHERE EXISTS (
      SELECT 1 FROM public.analytics_events e WHERE e.user_id = c.id AND e.created_at::date >= c.c + 30))
  FROM cohorts c
  GROUP BY c.c
  ORDER BY c.c DESC;
END; $$;

CREATE OR REPLACE FUNCTION public.admin_analytics_funnel()
RETURNS TABLE (step text, users bigint, step_order int)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;

  RETURN QUERY
  SELECT 'signup'::text, (SELECT count(*) FROM public.profiles), 1
  UNION ALL
  SELECT 'login', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE event_name IN ('login','signup','app_opened')), 2
  UNION ALL
  SELECT 'dashboard_viewed', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE event_name = 'dashboard_viewed'), 3
  UNION ALL
  SELECT 'first_transaction', (SELECT count(DISTINCT user_id) FROM public.transactions), 4
  UNION ALL
  SELECT 'second_visit', (SELECT count(*) FROM (
      SELECT user_id FROM public.analytics_events WHERE event_name IN ('app_opened','dashboard_viewed')
      GROUP BY user_id HAVING count(DISTINCT created_at::date) >= 2) s), 5
  UNION ALL
  SELECT 'active_user', (SELECT count(DISTINCT user_id) FROM public.analytics_events WHERE created_at > now() - interval '30 days'), 6
  ORDER BY 3;
END; $$;

REVOKE ALL ON FUNCTION public.admin_analytics_overview(date, date) FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_analytics_daily(date, date) FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_analytics_features(date, date) FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_analytics_retention() FROM public, anon;
REVOKE ALL ON FUNCTION public.admin_analytics_funnel() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_analytics_overview(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_analytics_daily(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_analytics_features(date, date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_analytics_retention() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_analytics_funnel() TO authenticated;