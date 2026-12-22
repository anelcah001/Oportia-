# Public API grants hardening — 22 December 2026

## Why this was changed

A live privilege audit found that the `anon` role had broad table privileges on several public-schema tables even where the RLS policy did not permit anonymous writes. RLS remained the row-level boundary, but the table grants were wider than the application needed. Supabase documents that grants control whether a role can reach a table through the Data API, while RLS controls which rows can be read or changed.

Reference: https://supabase.com/docs/guides/api/securing-your-api

## Applied migrations

- `20261222074633_harden_remaining_public_api_grants`
- `20261222074654_harden_public_sequence_defaults`

The SQL source files with matching migration versions are committed under `supabase/migrations/` on `independent-runtime`.

Changes:
- Anonymous privileges were removed from application guides, categories, newsroom, reports and source-import-run tables.
- Anonymous SELECT was restored only on categories, application guides and newsroom, preserving the public read paths under their existing RLS policies.
- Authenticated category writes were removed; categories are read-only to browser roles.
- Anonymous and authenticated access to source-import-run records was removed because no browser workflow or RLS policy exists for that internal table.
- Non-application TRUNCATE, REFERENCES and TRIGGER privileges were removed from authenticated application-guide, newsroom and report workflows.
- Future objects created by the `postgres` migration owner in `public` no longer inherit table privileges, function EXECUTE grants or sequence privileges for API roles. New application objects must explicitly grant only what they need.

Existing member/admin CRUD privileges on application guides, newsroom and reports remain subject to their existing RLS policies. The migration did not alter rows, table definitions, policies, or user data.

## Verification performed

Read-only privilege checks after applying both migrations confirmed:
- `anon` can SELECT categories, application guides and newsroom.
- `anon` cannot INSERT categories or application guides, DELETE newsroom, read opportunity reports, or read source-import-run records.
- `authenticated` cannot INSERT categories or read source-import-run records.
- `authenticated` cannot TRUNCATE application guides or create triggers on newsroom.
- The `postgres` default ACL for public-schema tables, functions and sequences now lists only `postgres` privileges.
- Supabase Security Advisor returned one remaining warning: leaked-password protection is disabled. No other security warning was returned in the checked result.

## Live browser regression test

A read-only anonymous browser smoke test after the migrations passed:
- Homepage and 14 category tiles
- Category selection and empty state
- Newsroom
- Saved page sign-in gate
- Applications page sign-in gate
- How It Works page

No permission-denied errors or broken pages were observed. This confirms the public UI still works after the grant changes; it does not certify authenticated member/admin workflows or database isolation between two users.

## Remaining work

1. Enable leaked-password protection in Supabase Auth settings and re-check the Security Advisor.
2. Test authenticated sign-up, sign-in, callback, password recovery and sign-out on the independent host.
3. Test two separate member accounts for profile, saved-item and application isolation.
4. Test admin source discovery, enrichment, manual intake, verification, publication and rejection workflows.
5. Keep the Floot production service and existing custom-domain configuration unchanged until all release gates pass.
