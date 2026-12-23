# Oportia catalogue freshness and launch follow-up — 24 December 2026

## Work completed

- Rechecked the independent-runtime branch build and Cloudflare Pages preview workflow for commit `271cc00e852d3f7bd8848d5752b59b628fb57d53`.
- Both workflows completed successfully. The preview job passed frontend type-check, runtime adapter tests, Functions type-check, production build, SPA fallback validation, Cloudflare deployment, and deployed route/API-guard smoke tests.
- Confirmed the deployed smoke-test scope is limited: eight public route responses and anonymous POST rejection (401 + no-store) for `/_api/discover` and `/_api/enrich`. It does not test authenticated account flows or user data persistence.
- Rechecked the connected Supabase project read-only. Catalogue imports remain drafts; no records were approved or published.

## Catalogue snapshot and data-quality finding

The previously audited catalogue baseline is 470 records, including 453 pending drafts and zero verified/published opportunities. A new query of the earliest-deadline pending records found records with deadline dates on 23 and 24 December 2026 still in the pending queue. Several other records have near-term deadlines, but their eligibility and application-requirements fields are empty. These must not be presented as verified listings.

A targeted lookup for UN Careers job ID 290287 found no matching record in the current opportunities table. The official UN Careers job-search results currently list:

- **PROGRAMME MANAGEMENT OFFICER, P4**
- Job ID: 290287
- United Nations Environment Programme
- Duty station: Nairobi
- Date posted: 23 December 2026
- Deadline shown in the official search result: 6 January 2027
- Official application/detail URL: https://careers.un.org/jobSearchDescription/290287?language=en

This is a promising discovery candidate, not a verified Oportia listing. The full official detail page must be checked in the UN application portal, including education, years and type of experience, language requirements, and deadline. The listing is not inserted or published by this audit. An independent job aggregator showed a conflicting deadline, reinforcing the need to rely on the official employer record.

## Supabase security advisor

The current Security Advisor reports:
- INFO: `public.source_import_runs` has RLS enabled with no policies. This currently denies access through ordinary RLS roles; confirm whether this is intentional service-only audit data before changing it.
- WARN: leaked-password protection is disabled. This is an Auth dashboard setting and was not changed. Do not claim it is resolved.

## Remaining release gates

1. Test sign-up, email confirmation, sign-in, callback, sign-out, password recovery and password update on the exact Pages preview origin.
2. Verify the preview uses the intended Supabase project and confirm redirect allow-list entries for the preview host while preserving the Floot callback.
3. Run real authenticated save/unsave and application-tracker persistence tests, including two-user isolation.
4. Test admin review, discovery and enrichment with an actual admin session; imported records must remain drafts.
5. Complete deployed negative tests for private-address and redirect-to-private egress attempts using controlled test endpoints.
6. Build a small verified catalogue batch with full official eligibility, requirements, deadlines, benefits and application links; publish only after admin review.
7. Confirm Cloudflare production branch ownership, custom domain/TLS, rollback and production environment before any cutover.

## Release posture

The independent preview is deployable and its automated public-route and anonymous API-guard checks pass. It is **not yet approved for production cutover**. Keep https://oportia.floot.app available as the established production service. Do not trigger the guarded production promotion workflow until the authenticated, data, security and catalogue gates above are complete.

No production records, authentication settings, or database schema were changed during this audit.
