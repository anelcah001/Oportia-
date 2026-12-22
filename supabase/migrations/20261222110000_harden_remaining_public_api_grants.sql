-- Narrow remaining anonymous grants and prevent new public-schema objects
-- from inheriting broad Data API privileges by default.
--
-- Public reads are intentionally preserved for categories, verified application
-- guides, and published newsroom content through their existing RLS policies.
-- Existing authenticated admin workflows keep their row-level CRUD grants.

REVOKE ALL ON TABLE
  public.application_guides,
  public.categories,
  public.opportunity_news,
  public.opportunity_reports,
  public.source_import_runs
FROM anon;

GRANT SELECT ON TABLE
  public.application_guides,
  public.categories,
  public.opportunity_news
TO anon;

-- Categories are a public read-only taxonomy; no client-side writes are needed.
REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
ON TABLE public.categories
FROM authenticated;
GRANT SELECT ON TABLE public.categories TO authenticated;

-- Import-run records are internal operational data. No browser role currently
-- has an RLS policy or a product workflow for this table.
REVOKE ALL ON TABLE public.source_import_runs FROM anon, authenticated;

-- Remove non-application privileges while preserving admin/member CRUD that
-- remains governed by the existing RLS policies.
REVOKE TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.application_guides,
  public.opportunity_news,
  public.opportunity_reports
FROM authenticated;

-- Future objects created by the postgres migration owner must opt in to Data
-- API access explicitly. Existing tables/functions are not changed by defaults.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC, anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE USAGE, SELECT ON SEQUENCES FROM anon, authenticated, service_role;
