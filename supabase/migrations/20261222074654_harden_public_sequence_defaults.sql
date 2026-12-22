-- Sequences are not part of Oportia's browser-facing data API.
-- Remove all future sequence privileges from API roles; grant explicitly only
-- if a future feature genuinely needs sequence access.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, service_role;
