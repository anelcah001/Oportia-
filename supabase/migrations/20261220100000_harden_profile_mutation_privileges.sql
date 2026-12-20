-- Profiles are created by the trusted auth-user trigger, not by browser clients.
-- Members may update profile fields, but must never create/delete profile rows or assign roles.
REVOKE INSERT ON TABLE public.profiles FROM anon, authenticated;
REVOKE INSERT (
  id, full_name, country, bio, avatar_url, created_at, updated_at, role,
  nationality, education_level, field_of_study, experience_level,
  opportunity_types, preferred_countries, interests, remote_only
) ON TABLE public.profiles FROM anon, authenticated;
REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public.profiles FROM anon, authenticated;
REVOKE UPDATE ON TABLE public.profiles FROM anon, authenticated;
GRANT UPDATE (
  full_name, country, bio, avatar_url, nationality, education_level,
  field_of_study, experience_level, opportunity_types, preferred_countries,
  interests, remote_only
) ON TABLE public.profiles TO authenticated;
