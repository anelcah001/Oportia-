-- The owner-membership function is invoked only by the provider_profiles INSERT trigger.
-- It must not be callable as a public PostgREST RPC by anonymous or signed-in clients.
REVOKE ALL ON FUNCTION public.add_provider_owner_membership() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.add_provider_owner_membership() FROM anon, authenticated;
