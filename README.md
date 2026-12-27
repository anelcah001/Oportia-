# Oportia

**Discover. Verify. Apply.**

Oportia is a mobile-first global opportunity discovery platform for scholarships, jobs, grants, fellowships, competitions and related programmes.

## Production application

The existing Floot application remains the established production service at https://oportia.floot.app. The independent Cloudflare Pages deployment is now live at https://oportia-1zg.pages.dev and has passed repeated production builds. Keep Floot available until the independent host passes the remaining end-to-end release gates and any custom-domain cutover is deliberately completed.

## Independent runtime

The `independent-runtime` branch now contains a standalone Vite + React runtime, route map, PWA assets, Supabase client, and serverless adapters for discovery and enrichment.

The independent runtime has completed successful clean installs, frontend type-checks, serverless adapter checks, production builds, and Cloudflare Pages deployments. The latest verified independent build ran 34 runtime tests with 34 passing and zero failures. The current Cloudflare Pages deployment is live at https://oportia-1zg.pages.dev. A successful build or deployment does not by itself prove every account flow or security control in production.

Configure the existing public Supabase client settings with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; see `.env.example`. These are browser-visible public settings. Never put a service-role key or other privileged secret in frontend configuration.

## Hosting security defaults

Vercel and Cloudflare Pages configurations include baseline response headers: `nosniff`, clickjacking protection, a strict referrer policy, and disabled camera/microphone/geolocation permissions. These headers are defense-in-depth and do not replace server-side authorization, Supabase RLS, or outbound-fetch egress controls.

## Independent Cloudflare Pages deployment

The Cloudflare Pages project is named `oportia`. The independent-runtime branch preview is https://independent-runtime.oportia-1zg.pages.dev. The project also responds at https://oportia-1zg.pages.dev, but its production-branch source and deployment ownership have not yet been independently confirmed. The repository tracks `cloudflare-preview.yml` for preview deployments, `independent-build.yml` for validation, and the guarded manual `cloudflare-production.yml` promotion workflow. A guarded manual promotion workflow is now tracked at `.github/workflows/cloudflare-production.yml`. It rebuilds and re-tests `independent-runtime`, then deploys it to the Pages production branch `main` only when a maintainer types the exact confirmation phrase `deploy-oportia-production`. It is not run automatically; do not promote until Supabase Auth redirect allow-lists and authenticated end-to-end acceptance tests are confirmed.

GitHub Actions requires the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Never put their values in source files, issue comments, documentation or frontend configuration. The Cloudflare token should be scoped to the minimum Pages deployment permission needed.

The independent Pages host is live, but a custom domain and production traffic cutover have not been completed. The repository contains a push-triggered `cloudflare-preview.yml` workflow that validates and deploys the `independent-runtime` branch to the Pages preview branch, plus a separate `independent-build.yml` validation workflow. The preview workflow also supports manual dispatch. The production workflow is manual and confirmation-gated; it does not change the custom domain or Supabase Auth settings. Confirm the Cloudflare Git integration / production branch and deployment history before treating pushes as production releases. Supabase Auth redirect allow-list and end-to-end checks must be confirmed for the new host before changing the primary public domain. Keep the Floot service available as a rollback path.

## Existing backend and data

The runtime continues to use the existing Supabase project in West EU/Ireland:
- Project reference: `cnmnhqeewmxyjcncmriu`
- Preserve this project and its data. Do not create a replacement database or run destructive migrations as part of the hosting migration.

## Live catalogue quality snapshot (27 December 2026)

A fresh read-only audit of the live database found 1,307 opportunity records: 909 draft/pending, 373 expired/pending, 17 archived/rejected, 7 verified/published and 1 verified/expired. 391 records have past deadlines; 1,252 lack populated eligibility text and 1,160 lack application requirements. Of 18 active sources, 8 have feed/API URLs and 10 have never recorded a check. Thirty-five pending records have a current/future deadline plus the core eligibility, requirements and official URL fields populated; these still require field-by-field human verification. See [the live catalogue audit (27 December)](docs/LIVE_CATALOGUE_AUDIT_2026-12-27.md). Keep imported records pending until official-source review is complete; prioritize accuracy over listing volume.

## Critical publishing rule

Imported opportunities must remain pending/unverified drafts. Only an administrator may publish an opportunity after checking its source, deadline, eligibility and requirements and recording a public HTTPS evidence URL. Automated discovery or enrichment must never publish records. Feed discovery skips entries whose deadline day has already passed and reports that count separately; existing records are not silently rewritten or archived.

## Remaining release blockers

- A custom domain and public production traffic cutover have not been completed.
- Cloudflare Pages Functions have documented platform-level blocking for private/reserved outbound IP destinations; Oportia-specific deployed negative tests are still required. The Vercel/Node adapter is not approved for untrusted outbound fetches until it has a separate egress control. See [the Cloudflare egress security review (22 December)](docs/CLOUDFLARE_EGRESS_SECURITY_REVIEW_2026-12-22.md).
- Supabase RLS and Auth redirects must be tested against the new host with anonymous, member and admin accounts.
- Sign-in, callback/password reset, saved items, application tracking, admin review, discovery, enrichment and publishing safeguards need end-to-end preview testing.
- Browser push is temporarily unavailable until an Oportia-owned service worker and sender are implemented.

See [the whole-product completion roadmap](docs/PRODUCT_COMPLETION_ROADMAP_2027.md), [the public API grants hardening report (22 December)](docs/PUBLIC_API_GRANTS_HARDENING_2026-12-22.md), [the live launch-readiness audit (20 December)](docs/LAUNCH_READINESS_AUDIT_2026-12-20.md), [the official feed validation audit](docs/FEED_SOURCE_VALIDATION_2026-12-20.md), [the security configuration follow-up](docs/SECURITY_CONFIGURATION_FOLLOWUP_2026-12-20.md), [the public browser smoke-test report](docs/BROWSER_SMOKE_TEST_2026-12-20.md), [the atomic review implementation](docs/ATOMIC_OPPORTUNITY_REVIEW_2026-12-20.md), [the independent runtime status](docs/INDEPENDENT_RUNTIME_STATUS_2026-12-19.md), [source-level security review](docs/SECURITY_REVIEW_2026-12-18.md), [quality and release gates](docs/QUALITY_AND_RELEASE_GATES_2026-12-18.md), and [matching rules](docs/MATCHING_RULES.md) for detailed architecture, safeguards and remaining acceptance tests.

## Operating rule

Do not claim a backup, build, test, migration or deployment is complete unless its result has been independently verified. Keep the existing Floot production site available until the independent replacement passes every release gate.
