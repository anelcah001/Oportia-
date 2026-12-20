# Oportia launch-readiness audit — 20 December 2026

## Executive decision

The independent application is buildable and deployed, but it is **not ready to replace the current production site**. Keep https://oportia.floot.app authoritative and keep the existing Supabase project unchanged until the release gates below are passed.

## Independently confirmed live state

Read-only checks were run against Supabase project `cnmnhqeewmxyjcncmriu` on 20 December 2026.

| Measure | Live result |
|---|---:|
| Opportunity records | 468 |
| Pending verification | 451 |
| Verified and publicly published | 0 |
| Records with past application deadline | 349 |
| Records missing application URL | 17 |
| Records missing eligibility text | 468 |
| Records missing application requirements | 468 |
| Source records | 19 |
| Active sources | 18 |
| Active sources with a configured feed URL | 2 |
| Verification log records | 21 |

The opportunity table uses `application_deadline` (not `deadline`); the source table is `oportia_sources` (not `sources`). Keep these actual schema names in future audits and tooling.

These are catalogue-quality findings, not permission to mass-edit records. Do not bulk-publish, fabricate eligibility or requirements, silently delete expired records, or change source statuses to make dashboard counts look better.

## Deployment and build status

- Independent runtime branch: `independent-runtime`.
- Independent host: https://oportia-1zg.pages.dev.
- Latest recorded independent build: GitHub Actions run #141, commit `5af674507bb87a18c2cbb49add6b0e8867705420`, completed successfully on 19 December 2026.
- Run #141 completed dependency installation, frontend type-check, runtime tests, serverless-function type-check, production build, Pages fallback creation and artifact upload.
- The latest recorded Pages production deployment is deployment #14, successful on 19 December 2026.
- A non-destructive browser smoke test previously confirmed the homepage, `/how-it-works`, `/sign-in`, and the signed-out `/admin` gate.
- Existing Supabase project remains in West EU/Ireland. RLS is enabled on all 11 public application tables; this is not proof that every role/ownership policy has passed live end-to-end testing.
- The existing Floot host remains the current production URL. No custom-domain cutover is recorded.

## Work completed in the independent runtime

- Vite + React runtime and route map.
- PWA manifest and locally hosted app assets.
- Supabase client reuse without creating a replacement project.
- Cloudflare Pages build/deploy workflows and Vercel-compatible API adapters.
- Request-body limits, no-store/security response headers, POST-only serverless handlers.
- Admin-authenticated discovery and pending-record enrichment.
- Feed import creates pending drafts only; it does not publish.
- Deadline-day filtering for new discovery imports.
- Admin manual intake and a four-check verification/review flow.
- Public discovery pagination, saved-item unavailable states, and matching/date regression tests.

## Additional security work completed 20 December\n\n- Applied migration `20261220060532_profiles_least_privilege_update_grants`: anonymous profile table privileges revoked; authenticated UPDATE narrowed to 12 editable profile fields, excluding role, id and timestamps. Verified the resulting column grants with a read-only privilege query.\n- Supabase Security Advisor re-check: no health or performance warnings; one security warning remains — leaked password protection disabled. See [security configuration follow-up](SECURITY_CONFIGURATION_FOLLOWUP_2026-12-20.md). Enable this in Supabase Auth dashboard and re-run the advisor.\n\n## Public browser acceptance completed 20 December\n\n- The initial homepage/newsroom “permission denied for table profiles” regression was fixed by restoring anon SELECT privilege without adding an anon row policy.\n- After the latest independent-runtime preview deployment, all six public routes (`/`, `/how-it-works`, `/sign-in`, `/sign-up`, `/news`, `/admin`) were rechecked in a live browser. All rendered without errors; the homepage query completed with the intended zero-listing empty state and the admin route showed its signed-out gate. See [browser smoke test results](BROWSER_SMOKE_TEST_2026-12-20.md).\n- GitHub Actions build #171 completed successfully: 34 runtime tests passed, 0 failed; frontend/serverless type-checks, production build, SPA fallback check and artifact upload all passed. Cloudflare preview deployment #7 also completed successfully.\n\n## Atomic review workflow hardened 20 December\n\n- Applied `20261220061026_make_opportunity_review_and_audit_atomic`: approval/rejection and their verification-log records now commit in one transaction through authenticated admin-only SECURITY INVOKER RPCs. The reviewer is derived from the session, and stale pending-state changes fail safely. The frontend now calls the RPCs. SQL privilege and function-mode checks confirm only authenticated (plus database owner/service role) can execute them. See [atomic review implementation](ATOMIC_OPPORTUNITY_REVIEW_2026-12-20.md).\n- Live admin acceptance testing is still required; no real listing was published or rejected during this work.\n\n## Release blockers — ordered by risk

### P0 — Outbound-fetch network safety
Hostname allowlists and redirect rejection do not prevent DNS rebinding or a public-looking hostname resolving to a private address. Before enabling public feed fetching, implement a deployment-level egress control or a fetch layer that validates and pins resolved IPs while preserving TLS hostname verification. Until independently proven, keep discovery/enrichment restricted to trusted admins and trusted source configuration; never accept arbitrary user-supplied fetch URLs.

### P0 — Catalogue integrity and editorial review
No opportunity currently meets the public verified-and-published filter. The 451 pending imports must remain private until a human checks the official source, deadline, eligibility, requirements and application route. Prioritize a small number of high-quality, current listings over bulk volume. Every published record needs a public HTTPS evidence URL and all required verification checks.

### P0 — Live authorization tests
Run a non-destructive acceptance matrix with anonymous, ordinary-member and admin accounts:
- Public users see only verified and published opportunities/news.
- Members can access and mutate only their own profile, saved items and applications.
- Non-admins cannot access source configuration, review queues, reports, guides or newsroom administration.
- Expired/revoked sessions are rejected by discovery and enrichment.
- Publishing requires evidence and all manual verification checks.

Do not infer success from RLS being enabled alone.

### P1 — Production deployment workflow and Cloudflare confirmation\nThe repository now tracks a push-triggered preview deployment workflow for the `independent-runtime` branch, plus a separate CI build workflow. The preview deployment completed successfully (GitHub Actions run #4), and the public route smoke test passed on all six checked routes. The Cloudflare dashboard inspection attempt failed, so the connected Git integration, production branch and custom-domain state have not been independently confirmed. A separate production-deploy workflow and controlled custom-domain cutover are still required before relying on automatic production releases.\n\n### P1 — Auth and account flows on the independent host
Test sign-up, email confirmation, sign-in, auth callback, sign-out, forgot-password and reset-password on the Pages host, including mobile browsers. Only after the exact host is confirmed should it be added alongside the current callback in Supabase Auth redirect allow-lists. Do not remove the Floot callback.

### P1 — Member workflows
Test save/unsave, saved records that later become unavailable, application tracking, private notes, profile preference editing and personalised matching on mobile.

### P1 — Admin workflows
Test manual intake, duplicate detection, source editing, feed discovery, enrichment suggestions, verification evidence, approval, rejection/archive, guides, newsroom and reports. Confirm concurrent review does not produce misleading success messages. Make review-log and publication status writes atomic before launch.

### P1 — Source coverage
Only two active sources currently have feed URLs. Audit each source individually; validate official feeds/APIs and terms, record the exact official endpoint, document manual-check frequency where automation is unavailable, and test a limited draft-only import. Never assume a source's homepage is its feed URL.

### P2 — Browser push and launch operations
Implement an Oportia-owned service worker and secure push sender or explicitly defer push notifications from launch scope. Add monitoring for discovery failures, failed imports, stale feeds and admin publishing actions without logging bearer tokens or private user content.

## Safe execution sequence

1. Keep current production and Supabase untouched.
2. Resolve P0 egress safety and authorization tests.
3. Run full Pages-host member/admin acceptance tests.
4. Improve source coverage and manually verify a first small batch of genuinely current opportunities.
5. Complete mobile QA, accessibility, privacy/terms and incident/rollback checks.
6. Add/verify Auth redirects for the final host.
7. Only then plan a controlled custom-domain cutover with a tested rollback to Floot.

## Operating rules

- No destructive database migrations or replacement Supabase project.
- No service-role key in frontend code, Git, logs or documentation.
- No fabricated opportunity details or automatic publishing.
- No claims that a browser, account, auth or admin flow passed unless it was actually tested.
- Record test evidence and deployment IDs in this document or a dated follow-up before changing the release decision.
