# Oportia release follow-up — 24 December 2026

## Current engineering checks

Branch: `independent-runtime`  
Latest auth-fix commit reviewed: `ec9331308c5aa4ff04c3cb5f192563d49c3087f9`

- Cloudflare Pages preview workflow for this commit completed successfully, including frontend type-check, runtime adapter tests, Functions type-check, production build, SPA fallback validation, deployment and smoke tests.
- The independent-build workflow for the same commit remains in GitHub's `pending` state and currently reports no jobs. Do not label it passed. The preview workflow has independently completed its build and deployment checks.
- Public preview routes render the Oportia homepage, opportunity board and sign-in page.
- The opportunity board correctly displays an empty state: only verified listings may be public.
- The public content-fetch check is not an authenticated browser acceptance test and does not prove login or persistence.

## Authentication code changes

The auth callback implementation now uses a shared PKCE verifier flow for OAuth, email signup and password recovery. The callback preserves whether the code exchange originated from signup, OAuth or recovery; recovery is routed to the reset-password page. Four source-level regression tests cover these flows.

This confirms the implementation and test definitions are present. It does not prove email delivery or a complete real-mailbox flow. Earlier Supabase dashboard checks documented custom SMTP as disabled and the built-in email provider as rate-limited. Do not repeatedly trigger confirmation or recovery emails. A working sender configuration is still required for public signup and recovery.

## Database security recheck

- All 12 inspected public tables have Row Level Security enabled.
- The `source_import_runs` table has no RLS policies. A privilege query shows grants only to `postgres` and `service_role`; no grants were returned for `anon` or `authenticated`. This is consistent with a service-only operational table. Keep it that way unless a reviewed feature specifically requires member access.
- Existing member-owned profile, saved-opportunity and application policies remain in place.
- Supabase Auth leaked-password protection remains an open dashboard warning. It was not changed by this review.

## Catalogue integrity

The last recorded live catalogue audit found 470 opportunity records, with 453 pending drafts and zero verified/published opportunities. The public site must continue to withhold these drafts until official-source evidence, current deadlines, eligibility and requirements have been checked and an administrator approves publication. Never promote old imports merely to populate the homepage.

## Release decision

**No production cutover.** Keep the existing Floot service as production and retain the independent Cloudflare Pages deployment as the candidate. The remaining P0 acceptance work is:

1. Configure a working, appropriately authenticated email sender and complete real signup, confirmation, login and recovery tests.
2. Confirm the deployed preview uses the intended Supabase project and test member persistence plus cross-account isolation.
3. Test admin-only review, discovery and enrichment with both admin and non-admin accounts.
4. Complete deployed network-egress negative tests and review the leaked-password-protection warning.
5. Verify a small first set of live opportunities from their official pages and approve them manually.
6. Confirm production branch, domain, DNS/TLS and rollback ownership before any cutover.

No production data, schema, credentials or service settings were changed during this follow-up.
