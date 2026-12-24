# Oportia release follow-up — 24 December 2026

## Current engineering and deployment status

Branch: `independent-runtime`  
Latest code commit before this documentation update: `8795ddd2ccc867bd5819fc522148cfce44e0989e`

- Independent build workflow `51626262230` completed successfully: frontend type-check, standalone API tests, serverless API type-check, production bundle, Pages SPA fallback and artifact upload all passed.
- Cloudflare preview workflow `51626262188` completed successfully: all build checks, Cloudflare Pages deployment and deployed route/API guard smoke tests passed.
- Preview URL: https://independent-runtime.oportia-1zg.pages.dev/
- Direct content checks confirm homepage, signup/sign-in, recovery, newsroom, saved/application sign-in gates, admin sign-in gate, and policy pages render.
- `/opportunities` intentionally redirects to `/`; the homepage contains the opportunity board. This is the configured route, not a Pages fallback failure.
- The independent preview remains a preview. The existing Floot deployment remains the production fallback; no production cutover was performed.

## Authentication implementation and remaining verification

The auth callback uses a shared PKCE verifier flow for OAuth, email signup and password recovery. It preserves the originating flow and clears stale verifier state on callback errors and failed exchanges. Six regression/runtime tests pass in the latest successful workflow.

This proves the implementation and automated tests, not successful real-mailbox delivery. Supabase's built-in email provider was previously rate-limited and custom SMTP remains disabled. Public signup confirmation and password recovery cannot be declared launch-ready until an authenticated sender is configured and complete real email flows are tested. Do not repeatedly trigger emails against the provider rate limit.

## Catalogue audit and safe cleanup — 24 December 2026

A fresh read-only audit found 470 total opportunity records:
- 453 records were pending verification and draft publication.
- 367 had deadlines earlier than the database's current date at the initial audit (a date-only comparison, not an exact-time comparison).
- 19 records had no deadline.
- 17 records had no application URL.
- Zero records were verified and publicly published.

A narrow status cleanup was then applied to pending, unpublished draft records with a non-null deadline earlier than the database's current timestamp. It changed **369** records from `status='draft'` to `status='expired'`, preserving their content, source links, `verification_status='pending'`, and `publication_status='draft'`. No records were deleted or published.

Post-update verification:
- 369 expired / pending / draft-publication records.
- 84 still draft / pending / draft-publication records.
- 17 rejected / archived / draft-publication records.
- 470 total records.
- Zero publicly verified listings.
- 19 records still have no deadline; 17 still lack an application URL.

The public site must continue withholding all unverified records. Expired records remain in the database for audit/history and must not be republished without fresh official evidence.

## Official-source review work

The official-source review queue was expanded in commit `79261e9a9b7b42f392a507b210a729bc3606c914`:
https://github.com/anelcah001/Oportia-/blob/independent-runtime/docs/OFFICIAL_SOURCE_REVIEW_QUEUE_2026-12-24.md

Ten UN Careers detail pages were opened and key metadata captured. The queue explicitly keeps all ten as candidates pending complete eligibility, qualifications, language, required documents and live application-route review. The UNEP Video Editor listing's official deadline was corrected to 18 January 2027 (the earlier discovery note had 31 December 2026). No candidates were imported or published from this research.

## Database security posture

- The previous security audit found RLS enabled on all 12 inspected public tables.
- `source_import_runs` is service-only: no public/member grants were found; keep it that way.
- Existing member-owned profile, saved-opportunity and application policies remain in place.
- Supabase Auth leaked-password protection remains an open dashboard warning and needs review.
- No schema, credentials, auth-provider or service configuration was changed in this follow-up.

## Launch decision and P0 gates

**No production cutover.** Keep https://oportia.floot.app as the production fallback while the independent Cloudflare preview is validated.

1. Configure an authenticated email sender and test signup, confirmation, login, password recovery and logout with a real mailbox.
2. Confirm preview environment variables point to the intended Supabase project.
3. Test saved opportunities and application tracking persistence, including cross-account isolation.
4. Test admin-only review, discovery and enrichment with admin and non-admin accounts.
5. Complete deployed network-egress negative tests and review leaked-password protection.
6. Complete full-detail review of the first official opportunities; manually approve only those with complete current evidence.
7. Finalize privacy/terms operator identity, contact, effective dates and required legal review.
8. Confirm production branch, domain, DNS/TLS and rollback ownership before cutover.

Do not promote the preview or publish unverified catalogue records just to make the public board look populated.

## Additional official-source recheck — 24 December 2026

A second direct fetch pass reopened all ten UN Careers detail URLs in the research queue. All ten returned the same job IDs, titles, Nairobi duty station, organization, and displayed deadlines recorded above. The pages again exposed the headings for responsibilities/qualifications/languages but did not return the full body text for most of those sections. Therefore the ten remain pending full-detail review; this pass does not qualify any listing for publication.

The initial check of the similarly named /jobSearchDescription/jobfeed page shell was not the correct test of the configured feed URL. The exact configured URL is separately confirmed below as a real RSS 2.0 feed. The official application guidance confirms applicants start on the UN Careers website and select “Apply Now” from each job description page: https://careers.un.org/how-to-apply.

The Supabase warning audit was rerun. The only warning returned was **Leaked Password Protection Disabled**; security, performance and health checks all reported complete. No setting was changed. Remediation guidance: https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.

A fresh database status-group audit was also requested after the cleanup; retain the published-board rule of zero verified/public records until a human review approves a complete record.


### Correction — exact UN Careers RSS endpoint confirmed

The exact source URL already stored in Oportia, https://careers.un.org/jobfeed, was fetched directly on 24 December 2026 and returned an RSS 2.0 XML feed titled “United Nations Job Openings”, with a live GMT build timestamp and individual job items containing official detail-page URLs, job IDs, titles, duty stations, recruitment types, posting dates and deadlines. This is a valid official source feed. Keep the existing source configuration; do not replace it with the similarly named /jobSearchDescription/jobfeed page route. The feed output is broad/global and must be filtered by location and reviewed against each official detail page before publication.

Four additional entries were opened from that feed for Kenya/DRC relevance:

| Job ID | Official title | Duty station | Posted | Deadline | Review note |
|---|---|---|---|---|---|
| 290517 | PUBLIC INFORMATION ASSISTANT, G4 | Kinshasa, DRC | 16 Dec 2026 | 30 Dec 2026 | MONUSCO / Radio Okapi; full education, experience and language requirements still need capture. |
| 290370 | LOGISTICS OFFICER, P4 | Beni, DRC | 14 Dec 2026 | 28 Dec 2026 | Recruit-from-roster opening; do not imply open eligibility to all applicants. |
| 290176 | Program management associate | Nairobi, Kenya | 16 Dec 2026 | 27 Dec 2026 | UNEP consultant; full TOR, qualifications, duration and submission instructions still need capture. |
| 290593 | INTERN – Programme and Communication Support (2 Positions) | Nairobi, Kenya | 17 Dec 2026 | 4 Jan 2027 | UNEP internship; physical presence in Nairobi required; education/intern eligibility and other criteria still need capture. |

All four remain research candidates, not approved or imported. The official detail-page extraction still omits most qualification body text. Preserve the source and detail links, and manually verify full eligibility and the job-specific Apply Now route before any publication.


## Live verification addendum — 24 December 2026, 21:56 EAT

This addendum supersedes earlier workflow identifiers above where they differ.

### Independent preview CI

The current independent-runtime head `3878066aa77c5946f19c0f63e6d2dd0a9027a91e` has two completed successful push workflows:
- Independent build: run `51637357628`, conclusion `success`.
- Cloudflare Pages preview: run `51637357560`, conclusion `success`.

The preview remains available at https://independent-runtime.oportia-1zg.pages.dev/. A successful workflow is evidence of build/deployment and configured smoke checks; it is not a substitute for authenticated end-to-end acceptance.

### Fresh catalogue and access-policy audit

A new read-only Supabase audit reconfirmed 470 opportunity records:
- 369 expired / pending verification / draft publication.
- 84 draft / pending verification / draft publication.
- 17 archived / rejected / draft publication.
- 0 verified and publicly published.
- 19 missing deadlines; 17 missing application URLs.
- All 84 remaining draft/pending records currently have a non-empty application URL and either no deadline or a deadline not earlier than the database timestamp. This makes them review candidates only, not verified opportunities.

The public opportunity SELECT policy requires all three conditions: `status='published'`, `publication_status='published'`, and `verification_status='verified'`. Admins retain separate review access. No opportunity was published or otherwise modified during this audit.

The live `pg_policies` audit confirmed:
- Public users can read only published/verified opportunities and published news/guides under their respective policies.
- Opportunity/news/source/guide/verification mutations are admin-gated by authenticated profile role.
- Saved opportunities, applications and push subscriptions are scoped to `auth.uid()`.
- Opportunity reports can be submitted by authenticated users; report reads and moderation are admin-only.
- Profiles have own-row read/update policies for authenticated users; there is no anon SELECT policy despite the anon table grant, so RLS still denies anonymous profile reads.
- `source_import_runs` remains service-only as documented above.

No RLS policy, grant, schema, auth setting, or user record was changed by this audit.

### PR state

The three infrastructure PRs remain open drafts:
- #1 standalone extraction
- #2 DNS-pinned outbound fetch protection
- #5 evidence-backed enrichment, based on the secure runtime

PR #5 currently has no inline review threads. These PRs were deliberately not merged: #2 still requires deployed Node-origin connectivity and live egress-negative tests; #5 requires authenticated preview acceptance; #1 still requires end-to-end auth, user-data isolation, notification decision and device acceptance. Merging them without those gates would weaken the release posture.

### Current release decision

Keep the independent preview in validation and keep https://oportia.floot.app as the production fallback. The public board correctly remains empty until complete, current, official opportunities are human-verified. Do not weaken verification or RLS to create the appearance of a populated launch.


## Additional preview acceptance and source-review work — 24 December 2026

### Public route checks

A fresh uncached page extraction pass returned successfully for the independent Cloudflare preview's homepage, sign-in, sign-up, forgot-password, reset-password, newsroom, how-it-works, privacy, terms, admin, saved opportunities, application tracker, profile and opportunities routes. No route fetch errors were returned.

Observed behaviour:
- Admin, saved, applications and profile routes correctly show sign-in gates to a logged-out visitor.
- The opportunities path resolves to the homepage board and renders the intended empty-state message: only confirmed listings appear; unverified feed imports are withheld.
- The newsroom explicitly says it is being prepared and will not be filled with invented or unverified news.
- How-it-works explains the human-review process and distinguishes Oportia verification from provider endorsement or application success.
- Privacy and terms pages are present but explicitly identify themselves as publication drafts requiring operator/legal completion before broad public launch.

The live Floot fallback homepage also loaded successfully in the same pass. These checks establish public page rendering and logged-out route gates only; they do not prove signed-in persistence or admin mutations.

### Second official opportunity detail pass

All 14 Kenya/DRC candidate pages in the review queue were reopened in an uncached batch against the official UN Careers domain. Every URL returned successfully. Additional metadata and work-summary evidence was recorded in:
https://github.com/anelcah001/Oportia-/blob/independent-runtime/docs/OFFICIAL_SOURCE_REVIEW_QUEUE_2026-12-24.md

The second pass still did not expose complete eligibility, language, duration and submission requirements for most roles. No candidate was imported, verified or published. The queue remains research-only until a human reviewer captures the complete TOR/criteria and rechecks each live application route.

### Release interpretation

Public routes and the preview's logged-out access gates are rendering. The public board and newsroom remain intentionally empty rather than displaying unverified records. This is a functioning preview with incomplete launch readiness, not a production launch. The remaining authenticated acceptance and sender configuration cannot be honestly certified from anonymous page checks.


### Source ingestion audit — 24 December 2026

A read-only audit of `oportia_sources`, `opportunities`, `source_import_runs` and deployed Supabase Edge Functions identified the current ingestion bottleneck:

- 18 source records are configured: 17 active and one inactive test-only NASA news feed.
- The UN Careers RSS source accounts for 451 opportunity rows; WHO accounts for 2. The inactive NASA news source accounts for 16 retained test rows.
- The other active sources currently have zero opportunity rows, including Grants.gov, IOM, UNDP, UNESCO, UNICEF, WFP, African Union, ADB, FAO, UNHCR, UN Women, UNV, Erasmus Mundus, ReliefWeb and World Bank.
- The database's `source_import_runs` table currently contains no run records. This means the stored source catalogue is not evidence of an automated or scheduled import pipeline.
- The Supabase project currently exposes one active Edge Function: `import-grants-gov`. Its code requires an authenticated administrator bearer token, checks the admin profile, imports only official Grants.gov results, and deliberately stores them as pending/draft. It does not publish records.
- The importer uses the configured Grants.gov search2 API, stores no application URL until a reviewer confirms the provider's actual destination, and preserves the source detail URL.
- No function invocation was performed during this audit; no source rows or opportunity rows were changed.

**Root-cause distinction:** having a source URL or an active source record does not make a source ingest automatically. The project still needs a secure invocation/scheduling mechanism for the supported importers and dedicated adapters for other source platforms. Do not expose the admin-only importer publicly or disable its JWT/admin checks to simulate automation. The deployed function should be invoked only from an authenticated admin workflow or a separately secured scheduler.

### Ingestion readiness snapshot

| Layer | Current evidence |
|---|---|
| Official source catalogue | 18 sources configured |
| Validated UN Careers RSS feed | Confirmed; 451 existing rows |
| WHO feed | Configured; 2 existing rows |
| Grants.gov importer | One active admin-only Edge Function deployed; invocation not evidenced in import log |
| Other source adapters | Not yet evidenced as deployed importers |
| Import-run observability | No rows in `source_import_runs` |
| Public publishing | Remains fail-closed; zero verified/public opportunities |

This audit explains why the opportunity board remains empty despite many configured sources. The next implementation step is not to loosen verification; it is to build and validate a secure, observable import orchestration path, beginning with the already-deployed Grants.gov importer and the validated UN Careers RSS adapter.


A final scheduler check found none of `pg_cron`, `pg_net` or `http` installed in the Supabase database. Combined with the empty `source_import_runs` table, this confirms there is no database-side scheduled importer evidenced in this project today. No extension was enabled because a safe schedule also requires a secured invocation credential and a tested endpoint; installing a scheduler without those would not create a working pipeline.


## Import observability hardening — 24 December 2026 (latest)

- Added database function `public.record_admin_source_import_run` through migration `secure_admin_source_import_run_logging`.
- The function is `SECURITY DEFINER`, fixes its search path, requires a valid authenticated user whose `profiles.role` is `admin`, validates run status and non-negative counts, and only accepts a configured source ID.
- Execution is granted to `authenticated`; execution is revoked from `public` and `anon`. Permission inspection confirmed authenticated execution = true and anonymous execution = false.
- Discovery endpoint now records successful source runs with received/inserted/duplicate/invalid/expired counts and marks logging failure explicitly in its response.
- Follow-up endpoint change records `failed` or `partial` runs when an authorized administrator's discovery attempt fails after source authorization. It preserves the original discovery error if history logging is unavailable.
- Import writes remain `verification_status=pending`, `status=draft`, and `publication_status=draft`; no auto-publication path was added.
- Latest endpoint commit: `e750bb1857e8a06b6d58b68c101ebefca43e44ef`.
- Latest regression-test commit: `563cf10de3aa6d02663af584b501f5ad98d23880`.
- Cloudflare preview workflow for endpoint commit completed successfully: [run 51652532194](https://github.com/anelcah001/Oportia-/actions/runs/51652532194). It passed frontend type-check, runtime adapter tests, serverless function type-check, production build, SPA fallback verification, Cloudflare preview deployment, and route/API guard smoke tests.
- Current catalogue audit: 18 active sources; 8 have feed/listing URLs supported by the current discovery endpoint; 10 active sources still require feed URL configuration or dedicated adapters.
- Source import history remains empty because no signed-in administrator has yet triggered discovery. The preview deployment and public route checks do not establish an authenticated end-to-end import.
- The public board correctly continues to show zero verified/published opportunities. No unverified feed records were exposed.


## Live upstream source spot-check — 24 December 2026

The configured official listing endpoints were fetched again after the importer changes. This validates source availability only; it does not mean Oportia has imported or verified the listings.

- IOM official Oracle careers page responded with 198 open jobs and current vacancy/deadline fields.
- UNDP Oracle API requires the exact search-finder parameters used by the importer. A base request without those parameters returned zero; the importer's configured finder query returned 136 requisitions.
- UNESCO official careers listing returned vacancy rows with location, contract type, grade and closing dates.
- UNICEF official careers search returned current listings with requisition IDs, location and closing timestamps.
- UN Careers RSS returned a live feed with job IDs, office, duty station, recruitment type, posted date and deadline metadata.
- WFP Workday listing returned 103 jobs in the live spot-check.
- WHO's configured RSS endpoint responded with a current feed entry.
- Grants.gov uses a POST API request and was not validated by this GET-based page fetch.
- All source records remain private pending human verification. No upstream count was inserted into Oportia as a verified count.


## Administrator account recovery UI and latest preview validation — 24 December 2026

- Added a safe administrator-denial state to `pages/admin.tsx`: it shows a masked signed-in email, explains that the current account lacks the Oportia admin role, and provides a sign-out-and-switch-account action.
- This is a UI recovery aid only. It does not change account roles, grant privileges, or modify user data.
- The change is committed on `independent-runtime` as `5ad4743ded99ad029d8c0004afebfa29f323d979`.
- Latest push workflows for that commit both completed successfully:
  - Independent build run `51655207240`: type-check, adapter tests, serverless type-check, production build, SPA fallback verification and artifact upload all passed.
  - Cloudflare Pages preview run `51655207294`: frontend type-check, runtime adapter tests, serverless type-check, production build, SPA fallback verification, preview deployment and deployed route/API-guard smoke tests all passed.
- These workflows validate the deployed preview and public route guards; they do not prove authenticated admin access or a successful source import.
- Fresh database audit: 470 opportunities, 0 verified/published, 453 pending/draft, 18 active sources, and 0 source import-run records.
- The confirmed original administrator account is the only account currently assigned the admin role. The user must sign into that original account in the preview before an authenticated discovery run can be performed. No role changes were made.
- Next acceptance gate: sign in with the original administrator account, open `/admin`, run discovery on supported active feeds, and confirm that `source_import_runs` records the result. Imports must remain pending/private drafts; human review is still required before publication.
