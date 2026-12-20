-- Profiles least-privilege grants.
-- Owners retain the existing RLS-limited profile editing workflow.
-- The role, primary key, and server-managed timestamps are not client-updatable.
REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM anon;
REVOKE UPDATE ON TABLE public.profiles FROM authenticated;
GRANT UPDATE (
  full_name,
  country,
  bio,
  avatar_url,
  nationality,
  education_level,
  field_of_study,
  experience_level,
  opportunity_types,
  preferred_countries,
  interests,
  remote_only
) ON TABLE public.profiles TO authenticated;
