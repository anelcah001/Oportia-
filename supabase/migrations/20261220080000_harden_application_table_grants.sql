-- Least-privilege grants for Oportia application tables.
-- RLS policies remain the row-level authorization boundary.
REVOKE ALL ON TABLE
  public.profiles,
  public.saved_opportunities,
  public.user_applications,
  public.opportunities,
  public.verification_logs,
  public.oportia_sources,
  public.push_subscriptions
FROM anon;

-- Public visitors may only read opportunities that pass the existing public RLS policy.
GRANT SELECT ON TABLE public.opportunities TO anon;

-- Remove non-application privileges from authenticated users; required CRUD remains
-- subject to each table's existing RLS policies.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.profiles,
  public.saved_opportunities,
  public.user_applications,
  public.opportunities,
  public.verification_logs,
  public.oportia_sources,
  public.push_subscriptions
FROM authenticated;
