# Live catalogue and source audit — 22 December 2026

## Scope

Read-only aggregate queries against the existing Oportia Supabase project on 22 December 2026. No opportunity rows, source records, or newsroom records were changed by this audit.

## Current catalogue snapshot

| Measure | Live result |
|---|---:|
| Opportunity records | 470 |
| Pending verification | 453 |
| Verified and publicly published | 0 |
| Past application deadlines | 366 |
| Missing eligibility text | 470 |
| Missing application requirements | 470 |
| Missing application URL | 17 |
| Configured source records | 19 |
| Active sources | 18 |
| Active sources with feed URLs | 3 |
| Active sources without feed URLs | 15 |
| Active sources never checked | 16 |
| Newsroom records | 2 |
| Published newsroom records | 0 |
| Draft newsroom records | 2 |
| Categories | 24 |

The totals differ from the 19–20 December snapshot because new records have since been added. Always use a fresh database audit before making launch decisions.

## Opportunity records by source

| Source | Records | Pending | Past deadlines |
|---|---:|---:|---:|
| United Nations Careers — Job Feed | 451 | 451 | 366 |
| TEST — NASA RSS (inactive) | 16 | 0 | 0 |
| World Health Organization Careers | 2 | 2 | 0 |
| All other configured sources combined | 0 | 0 | 0 |

The 451 UN Careers records remain pending. The 366 past-deadline records must not be bulk-published. They should be reviewed and classified through a deliberate archive/expiry process, preserving audit history. Missing eligibility and requirements must be researched from official notices; never fabricate those fields.

## Source coverage

Three active sources currently have feed/API URLs configured:
- Grants.gov — Public Opportunities API
- United Nations Careers — Job Feed
- World Health Organization Careers

Only two active sources have a recorded `last_checked_at` timestamp. Sixteen active sources have never been checked. The configured feed URLs are not proof of a successful current import; check freshness and response quality in a controlled admin session.

The other 15 active sources remain manual. Validate each official API/RSS endpoint and its terms before adding it. ReliefWeb requires an approved API appname; FAO's RSS endpoint must be generated from its official UI; WHO's portal feed URL is already configured and should be checked for freshness.

## Publication rule

No public listing is currently ready to display. Continue to require a human administrator to verify the official source, current deadline (or explicitly no deadline), eligibility, requirements and official application route, and to record an HTTPS evidence URL. Discovery and enrichment must remain draft-only.

## Next operational work

1. Review a small sample of the 451 UN Careers imports and measure which records are current, complete and link to official detail pages.
2. Identify expired records for a reviewed archive/expiry workflow; do not silently delete or mass-edit them.
3. Run a controlled draft-only check of Grants.gov and WHO using an authenticated admin session.
4. Validate official endpoints for high-value manual sources, starting with FAO, ReliefWeb, WHO portal freshness, UNHCR, UNICEF, AU and Erasmus Mundus.
5. Publish the first small batch only after the complete verification checklist is satisfied.

## Evidence boundary

This audit contains aggregate counts and source-level counts only. It does not claim that authenticated discovery, member account workflows, admin review or publication were tested.

## Fresh pending-queue check — 22 December 2026

A second read-only query against the live database examined the 453 records still marked pending verification. This is a queue-only check, not a replacement for the full catalogue/source snapshot above.

| Pending-record quality check | Live result |
|---|---:|
| Pending records | 453 |
| Past application deadlines | 361 |
| No application deadline recorded | 2 |
| Missing application URL | 0 |
| Missing eligibility text | 453 |
| Missing application requirements | 453 |
| Missing description | 0 |

The initial snapshot above reports 366 expired records across the full catalogue; the fresh query reports 361 expired records within the 453 pending subset. These are different scopes and should not be compared as though they were the same denominator.

The current blockers are now clearer: pending records have source/detail text and application URLs, but none of the 453 has eligibility or application-requirement text. The team must retrieve those details from each official notice before publication. A present application URL is not proof that the link is current or official, and a non-empty description is not proof of completeness.

The latest query did not modify any rows. No records were approved, archived, or deleted.


## Fresh recheck — later on 22 December 2026

A subsequent read-only check was run directly against the live database. These values supersede earlier pending-queue counts above where they differ.

| Measure | Latest live result |
|---|---:|
| Pending opportunities | 453 |
| Pending records with past deadlines | 366 |
| Pending records without a deadline | 2 |
| Pending records missing application URL | 0 |
| Pending records missing source URL | 0 |
| Pending records missing description | 0 |
| Pending records missing eligibility | 453 |
| Pending records missing application requirements | 453 |
| UN Careers records with a future deadline | 85 |
| Active sources | 18 |
| Active sources with a feed/API URL | 3 |
| Active sources never checked | 16 |

Source distribution remains highly concentrated: 451 records from the UN Careers feed, 16 from the inactive NASA test source, and 2 from WHO. The 85 future-deadline UN records are still drafts and have not been approved. Their deadline and detail pages need a current official-page check before they can be considered for publication.

The direct official-page retrieval of a sample of UN vacancies exposed incomplete page extraction: some detail sections (including qualifications/special skills and languages) returned only headings. This is not sufficient evidence to populate eligibility or requirements. Keep those fields blank and the records pending until the full official notice is accessible and reviewed.

## Additional live security verification — 22 December 2026

A read-only query of `information_schema.column_privileges` confirmed that authenticated users have UPDATE privileges only on the 12 intended editable profile columns. The `role`, `id`, `created_at` and `updated_at` columns are not granted for authenticated UPDATE. Anonymous users have no UPDATE privileges. This confirms the live database is consistent with the tracked least-privilege migration; it is not a substitute for attempting cross-account access tests.

A read-only query of `pg_policies` confirmed the main access rules are present:
- Opportunities are readable by public/anonymous and authenticated users only when status, publication status and verification status are all published/verified, with administrators retaining review access.
- Application guides use the same published-and-verified gate, with administrator review access.
- Saved opportunities and application tracking are owner-scoped by `auth.uid()`.
- Source management, verification logs and newsroom write actions are administrator-scoped.
- User profile SELECT is owner-scoped by `auth.uid()`.

Supabase Security Advisor still reports one warning: leaked-password protection is disabled. This is an Auth dashboard setting, not a SQL privilege issue. It remains open until enabled in project Auth settings and confirmed cleared by a fresh advisor run.

No rows were updated, published, archived or deleted during these checks.


## Independent preview smoke test — 22 December 2026

The latest commit `89d193cfe9daeb380484e3c413a05ddf50210c4d` passed both GitHub Actions workflows:
- Independent build: success.
- Cloudflare Pages preview deployment: success.

A live browser smoke test against the deployed preview confirmed:
- The homepage renders with Oportia branding and discovery interface.
- Client-side navigation to `/how-it-works` succeeds.
- Client-side navigation to `/sign-in` succeeds and renders the sign-in form.
- `/opportunities` is intentionally routed to the homepage via the explicit React route redirect; it is not a separate listing page.
- The Cloudflare SPA fallback file `public/_redirects` routes unknown paths to `/index.html`.

An automated content fetcher initially reported 404s for client-rendered routes, but the live browser navigation test showed that `/how-it-works` and `/sign-in` work. Treat the browser result as the route acceptance evidence. The `/opportunities` redirect is intentional in `src/App.tsx`, not a deployment 404.

This smoke test did not submit authentication forms or verify Supabase sign-up, email confirmation, password reset, session persistence, member data isolation, or admin authorization. Those remain release gates.
