# Launch gate update — 24 December 2026

## Latest verified CI and preview deployment

Commit `b5f98c330e71ab7f07df60643eeba04a0c5c526d` updated the catalogue-freshness and release follow-up report.

Both workflows triggered by that commit completed successfully:

- Cloudflare Pages preview run #87: [51443317849](https://github.com/anelcah001/Oportia-/actions/runs/51443317849) — all steps successful, including dependency install, frontend type-check, runtime adapter tests, Functions type-check, production build, SPA fallback validation, Cloudflare deployment and deployed route/API guard smoke tests.
- Independent build run #317: [51443317927](https://github.com/anelcah001/Oportia-/actions/runs/51443317927) — all steps successful, including type-check, runtime tests, Functions type-check, production build, Pages fallback validation and build artifact upload.

This validates the code/build/deploy pipeline, not authenticated user acceptance.

## Authentication implementation review

Read-only code review confirms the independent client uses the intended Supabase project by default (`cnmnhqeewmxyjcncmriu`) and supports:
- password sign-in and sign-up;
- session refresh and sign-out;
- email callback token handling;
- password recovery and password update;
- saved-opportunity and application-tracker REST operations.

The client also allows `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to override the defaults. Therefore the actual deployed build environment still needs confirmation. Code presence is not proof that email callbacks, redirects, RLS, or persistence pass on the live preview.

## New discovery candidate — do not publish yet

UN Careers Job Opening 290287 appears in current search-indexed results as Programme Management Officer, P-4, UNEP, Nairobi, posted 23 December 2026. However, current secondary sources disagree on the closing date (6 January vs 7 January 2027), and the official careers page could not be retrieved in this audit session. The official detail URL is:

https://careers.un.org/jobSearchDescription/290287?language=en

Consequently:
- Do not create or publish a verified listing from this search result alone.
- Re-open the official vacancy in the UN Careers portal and confirm the exact deadline, education, experience and language criteria.
- Only then create a pending draft with direct official evidence and send it through admin approval.

## Supabase security findings still open

Current security issues are:
- Warning: leaked-password protection disabled in Supabase Auth.
- Informational: `public.source_import_runs` has RLS enabled and no policies. Confirm this is intentionally service-only before any schema/policy change.

Neither was changed in this audit.

## Current release decision

The independent preview and CI are green. The product is still **not cleared for public production cutover** because:
1. The live catalogue still has zero verified/published opportunities.
2. Authenticated sign-up, email callback, recovery, and session persistence have not been proven end-to-end on the deployed preview.
3. Saved-opportunity and application-tracker persistence and cross-user isolation have not been demonstrated against the exact preview database.
4. Admin review and discovery/enrichment still need authenticated live tests.
5. Deployed egress negative tests and Supabase Auth redirect configuration still need confirmation.

Keep https://oportia.floot.app as the established production service. Do not trigger the guarded production promotion or change the primary domain until these gates pass. No production records or database schema were changed.


## Follow-up verification — latest independent-runtime head

The follow-up audit was refreshed against commit `0f5a3b99df01856793d0602416825f4c1883ad6e`.

- Independent build run #318: [51444651614](https://github.com/anelcah001/Oportia-/actions/runs/51444651614) — completed successfully.
- Cloudflare Pages preview run #88: [51444651517](https://github.com/anelcah001/Oportia-/actions/runs/51444651517) — completed successfully, including deployment and public route/anonymous API guard smoke tests.
- The preview workflow tests public HTML route delivery and confirms anonymous POST requests to discovery/enrichment are rejected with HTTP 401 and no-store headers. These checks do not exercise authenticated user journeys.

## Auth delivery blocker confirmed

The deployed project is still configured with Supabase's built-in email provider; custom SMTP was confirmed OFF in the dashboard during this release session. Supabase's current documentation (updated 19 December 2026) states that the built-in provider is restricted to pre-authorized organization team addresses and currently allows only 2 emails per hour across the project. This is not a viable public sign-up or recovery delivery configuration.

The observed password-recovery `429` is consistent with the documented project-wide email limit. Do not repeatedly resend recovery or confirmation emails while the limit is active. Do not disable email confirmation as a workaround: Supabase explicitly warns that doing so can allow account creation using email addresses the user does not own.

Supabase documents that custom SMTP and the Send Email Auth Hook are supported on the Free Plan. Both require a separately configured sending service; the sending provider's sender-identity/domain requirements and free-tier terms must be checked before selecting one. No provider credentials, sender domain, or SMTP secrets have been supplied or configured. Never commit secrets or ask the user to paste them into chat.

References:
- https://supabase.com/docs/guides/auth/auth-smtp
- https://supabase.com/docs/guides/auth/rate-limits
- https://supabase.com/docs/guides/auth/testing-auth-flows

## Current release decision

The latest code/build/preview pipeline is green. The independent preview is still not cleared for public launch. The remaining P0 items include working public email delivery, a successful real-user signup/confirmation/sign-in/recovery test, member-data persistence and cross-account isolation, admin-only workflow acceptance, deployed egress-negative tests, and a verified production-branch/domain cutover plan. Keep Floot live and keep the production promotion workflow manual and gated.
