-- RLS policies on public opportunities and opportunity_news consult profiles
-- to distinguish administrators. anon needs table-level SELECT permission for
-- those policy subqueries, but profiles has no anon SELECT policy, so no rows
-- are exposed to anonymous users.
GRANT SELECT ON TABLE public.profiles TO anon;
