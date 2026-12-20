# Security configuration follow-up — 20 December 2026

## Completed in production database

Migration `20261220060532_profiles_least_privilege_update_grants` was applied successfully to Supabase project `cnmnhqeewmxyjcncmriu`.

It:
- Revokes all table privileges on `public.profiles` from the `anon` role.
- Revokes broad table-level UPDATE from `authenticated`.
- Grants authenticated profile owners UPDATE only on editable profile fields: full_name, country, bio, avatar_url, nationality, education_level, field_of_study, experience_level, opportunity_types, preferred_countries, interests and remote_only.
- Does not grant client UPDATE on role, id, created_at or updated_at.
- Preserves existing owner-only RLS and the existing role-protection triggers.

A follow-up read-only privilege query confirmed exactly the 12 intended authenticated UPDATE columns and no UPDATE columns for anon. The migration is recorded in Supabase migration history and tracked in this repository at `supabase/migrations/20261220060532_profiles_least_privilege_update_grants.sql`.

## Remaining account-level security setting

Supabase Security Advisor currently reports one warning:

**Leaked Password Protection Disabled**

Enable leaked-password protection in the Supabase Dashboard under Authentication / Security and password settings (the exact menu label may vary). This feature checks passwords against HaveIBeenPwned. This setting is managed by the Auth project configuration and was not changed by the SQL migration.

After enabling it, re-run the Supabase Security Advisor and verify that `auth_leaked_password_protection` is cleared. Do not claim the warning is resolved until the advisor confirms it.

## Current advisor snapshot after migration

- Security: one warning — leaked password protection disabled.
- Health: no warnings returned.
- Performance: no warnings returned.

These checks are platform-advisor snapshots, not substitutes for live anonymous/member/admin acceptance tests.
