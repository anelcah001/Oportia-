-- Permit RLS policy expressions that consult profiles to run for anon.
-- The profiles table still has no anon SELECT policy, so anonymous users see no
-- profile rows. This is a SELECT privilege only; no anonymous writes are granted.
GRANT SELECT ON TABLE public.profiles TO anon;
