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
- Latest independent build: GitHub Actions run #177, commit `a7e8c3670fdb0ad4e7e2e0393dafbcb6a0533d59`, completed successfully on 20 December 2026. It passed dependency installation, frontend type-check, runtime tests, serverless-function type-check, production build, Pages fallback validation and artifact upload.
- Latest preview deployment: Cloudflare Pages workflow run #13, same commit, completed successfully on 20 December 2026.
- Cloudflare Pages project `oportia` was inspected read-only: production branch `main`; preview branch `independent-runtime`; Git integration is not connected; no custom domains are configured; no Cloudflare Pages environment variables or bindings were visible.
- Preview URL: https://oportia-1zg.pages.dev. Current production deployment remains on the Pages `main` branch, and the existing Floot host remains the current public product URL. No custom-domain cutover occurred.
- A post-deployment live browser smoke test confirmed `/`, `/how-it-works`, `/sign-in`, `/sign-up`, `/news` and the signed-out `/admin` gate.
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
The current fetch helpers require HTTPS, reject IP literals and local hostnames, constrain feed hosts to the configured official source hostname (with two explicit API exceptions), and reject redirects. This is useful defence-in-depth but **does not prevent DNS rebinding or a public-looking hostname resolving to a private address**. A Cloudflare Workers-compatible egress proxy or fetch layer that validates and pins resolved IPs while preserving TLS hostname verification is still required for a full fix. Until independently proven, keep discovery/enrichment restricted to trusted admins and trusted source configuration; never accept arbitrary user-supplied fetch URLs.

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

### P1 — Production deployment and Cloudflare configuration\nA guarded manual workflow now exists at `.github/workflows/cloudflare-production.yml`. It rebuilds and retests `independent-runtime`, then deploys it to Pages branch `main` only after a maintainer enters the exact confirmation phrase and passes the `oportia-production` environment protection rule. The environment requires reviewer approval and allows deployments only from `independent-runtime`; the administrator bypass remains enabled. The workflow has not been triggered. Cloudflare Pages has no Git integration and no custom domain; deployments are currently driven by GitHub Actions/Wrangler. GitHub repository-level `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` secrets exist (values were not viewed). The `oportia-preview` environment exists and has no environment-scoped secrets; repository-level secrets are used by the working preview workflow. The `oportia-production` environment has now been created with a required reviewer (`anelcah001`) and a deployment branch restriction allowing only `independent-runtime`. The default administrator bypass option remains enabled. No production workflow has been run. Do not promote until authenticated acceptance tests and Auth redirect configuration are complete.\n\n### P1 — Auth and account flows on the independent host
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


## Addendum — 22 December 2026

A fresh read-only database audit supersedes the 19–20 December catalogue counts: 470 opportunities, 453 pending, 0 verified-and-published, 366 past-deadline, 470 missing eligibility text, 470 missing application-requirements text and 17 missing application URLs. There are 18 active sources, 3 active feed/API URLs and 16 active sources never checked. The newsroom has 2 drafts and 0 published articles. See [the live catalogue audit](LIVE_CATALOGUE_AUDIT_2026-12-22.md).

The Cloudflare Pages Functions outbound-fetch risk has been refined after reviewing current Cloudflare Workers Fetch documentation. Deployed global `fetch()` blocks direct private/loopback/link-local IP literals, hostnames resolving to reserved/private IP ranges, and internal Cloudflare IPs. Oportia retains its HTTPS/hostname allowlists, same-source enrichment restriction and manual redirect rejection. For Cloudflare Pages, classify private/reserved IP egress as **platform-protected, pending Oportia-specific deployed negative tests** rather than an unmitigated platform gap. Do not extend this conclusion to the Vercel/Node adapter; no equivalent Vercel egress control has been demonstrated. See [the Cloudflare egress review](CLOUDFLARE_EGRESS_SECURITY_REVIEW_2026-12-22.md).

On 22 December, least-privilege grants were tightened for remaining public-schema tables and future `postgres`-owned public-schema objects. The existing public read paths were preserved. Read-only privilege checks confirmed anonymous SELECT remains available only where the public UI needs it among the affected tables; browser writes to categories/guides/news, reads of reports/import runs, and non-application trigger/truncate privileges were removed. The `postgres` default ACL now grants no Data API privileges to anon/authenticated/service_role on future tables, no default function EXECUTE to API roles/PUBLIC, and no default sequence privileges to API roles. See [the grant-hardening report](PUBLIC_API_GRANTS_HARDENING_2026-12-22.md).

A post-migration anonymous browser smoke test passed the homepage, categories, newsroom, saved sign-in gate, applications sign-in gate and How It Works page with no permission-denied errors or broken pages. This remains a public-only test; member/admin workflows and two-account isolation remain unverified.

Supabase Security Advisor still reports one warning: leaked-password protection is disabled. This setting must be enabled in the Auth dashboard and the advisor re-run. No Auth setting was changed by the database migrations.
