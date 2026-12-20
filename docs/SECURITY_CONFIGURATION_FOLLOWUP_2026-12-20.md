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

## Anonymous RLS subquery compatibility fix

A live anonymous browser smoke test exposed a regression after removing all anonymous privileges: public opportunity/news RLS policies query the profiles table to distinguish administrators, and Postgres needs the role to have SELECT privilege for that policy subquery even though row-level security must still return zero profile rows to anonymous users.

A second migration, `20261220060804_restore_anon_profile_select_for_rls_subqueries`, restores **SELECT only** to anon. It does not restore anonymous writes or add an anonymous profile SELECT policy. A read-only SQL test executed as role `anon` confirmed:
- Visible profile rows: 0.
- Public verified/published opportunities: 0 (there are currently no verified/published listings).
- Public published news: 0.

This preserves least-privilege profile access while allowing the public RLS policy expressions to execute. Both migration files are tracked under `supabase/migrations/` with their exact applied version identifiers.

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
