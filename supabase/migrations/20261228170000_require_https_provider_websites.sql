-- Provider profile websites are public links shown in the admin verification workspace.
-- Restrict them to HTTPS so a submitted profile cannot inject unsafe schemes.
alter table public.provider_profiles
  add constraint provider_profiles_website_https
  check (website_url is null or website_url ~ '^https://[^[:space:]]+$');