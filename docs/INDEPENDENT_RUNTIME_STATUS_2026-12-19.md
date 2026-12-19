# Oportia independent runtime — 19 December 2026

## What this branch establishes

This branch creates a standalone browser runtime around the recovered Oportia React application:

- Vite + React 19 entry point and build configuration.
- Explicit React Router route map for discovery, opportunity details, authentication, member pages, newsroom and admin pages.
- Global React Query, theme, tooltip and toast providers retained from the source project.
- Public PWA manifest and local Oportia icon; no manifest dependency on Floot's asset CDN.
- Existing Supabase project retained. The browser client accepts VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, with current public project values as fallbacks.
- GitHub Actions uses the committed lockfile, type-checks frontend and serverless handlers, tests runtime adapters, builds the application and uploads oportia-independent-dist.
- Hosting adapters are prepared for Cloudflare Pages Functions and Vercel Node.js Functions; browser /_api/* calls are rewritten for Vercel.
- Baseline browser security headers are configured for both supported hosting targets.
- Authenticated discovery/enrichment API responses receive private no-store and security headers through both hosting adapters.
- Discovery and enrichment endpoints use a shared 1 MiB byte-limited request reader, including streamed-byte checks and HTTP 413 handling. Discovery now skips feed entries whose deadline calendar day has passed, while preserving entries with no deadline or today's deadline for human review.
- Vercel adapter rejects non-POST requests and caps request bodies; Cloudflare Pages exposes POST handlers for the same endpoints.
- Discovery is restricted to the linked source homepage or explicitly approved API hosts. Enrichment is restricted to the linked source hostname and refuses redirects.
- Imported records remain draft and pending; discovery does not publish opportunities.
- Admin manual intake creates private, unverified, unpublished opportunity drafts from official HTTPS source pages, with canonical-source duplicate detection and unique slugs. Manual intake does not bypass the existing human review queue.
- The admin review workspace includes completeness and duplicate/expiry flags, editable details that remain pending, official-page enrichment suggestions for human review, four explicit verification checks, evidence URL capture, and separate verify/publish or reject/archive actions.

## Source recovery and dependency notes

The branch was compared against the current Floot project inventory. Runtime source paths returned by that inventory are represented in the GitHub branch, including shared UI components, page styles/layouts and public static files. Example/demo components and development-only Floot metadata are intentionally excluded.

Floot exposed the resolved application dependency map but not the original package manifest, lockfile or Vite toolchain. Runtime dependency versions were copied from the exposed map; Vite, its React plugin and TypeScript are selected replacement build tools. A lockfile is committed and CI uses npm ci.

## Validation status

GitHub Actions run #118 (19 December 2026, commit a3df993d9d738a8ea8d2cca51a526a3795e9124d) completed successfully. The clean install, frontend type-check, runtime adapter tests, serverless-function type-check, production build, Pages fallback generation and artifact upload all passed. The runtime test suite reported 29 tests passed and zero failed, including URL validation, request-body limits, API security headers and adapter behaviour.

Cloudflare Pages production deployment run #9 (GitHub Actions run 50489631302) also completed successfully. The live independent host is https://oportia-1zg.pages.dev. A subsequent controlled main deployment, run #10 (50489872513), also completed successfully. After the deadline-filtering improvement, deployment #11 (50490209110) completed successfully. Deployment #12 (50513361359) completed successfully and includes the manual admin opportunity-intake form. The manual intake client now validates the signed-in creator identity and required field lengths before insert; the independent build CI run #139 (50513727107) passed all frontend, adapter, function type-check and production-build steps. Deployment #13 (50514028124) completed successfully. Deployment #14 (50515451637) also completed successfully and includes the latest independent-runtime commit, including the internal How it works navigation fix. A non-destructive browser smoke test after deployment #14 confirmed the homepage, /how-it-works, /sign-in and signed-out /admin gate all load with no visible errors or 404s. The homepage correctly shows zero public listings because no opportunities are currently verified and published. No forms were submitted and no account or production data was changed. The authenticated admin dashboard and manual intake form still require a browser profile signed in to the Pages host for final visual QA. The live Pages URL does not mean the custom domain has been cut over or that all user flows have passed end-to-end.

## Existing Supabase verification

The existing Supabase project was confirmed active and healthy in West EU. The public schema has 11 application tables, and RLS is enabled on all 11. A read-only policy review confirmed broad public-read restrictions for published/verified opportunities and published news, owner-scoped profile/member records, and administrative role checks. This was not an end-to-end authorization test. No Supabase Edge Functions currently exist.

The Supabase security advisor reported one warning: leaked-password protection is disabled. No Auth setting, database policy or production data was changed during the audit.

A read-only catalogue audit on 19 December 2026 found 19 configured source records (18 active), 468 opportunity records, 451 pending UN Careers imports, and zero opportunities both verified and published. Only two active sources currently have feed URLs configured; most active source records still require a validated feed/API or a documented manual collection process. All 468 records currently lack populated eligibility and application-requirements fields; 349 have a past deadline and 17 lack an application URL. These counts are an operational snapshot, not a claim that the pending records have been reviewed. A new discovery guard now skips expired feed entries before insertion and reports the skipped count; it does not rewrite or archive the existing records.

## Hosting and migration safeguards

- Do not switch the live Oportia URL yet. https://oportia.floot.app remains current production.
- Do not create a new Supabase project, migrate/delete data or change existing tables.
- Keep the existing Supabase Auth redirect allow-list intact until the replacement host URL is known; then add the new URL alongside the current production callback.
- The current Supabase publishable key is a public browser key, not a service-role secret. Never add a service-role key to this repository or build environment.
- Imported opportunities must remain pending/unverified. Only the human admin verification workflow may publish them.
- The default build workflow is validation-only and uploads oportia-independent-dist.
- Cloudflare Pages project `oportia` is configured, and the main Pages deployment workflow has successfully deployed the independent runtime to https://oportia-1zg.pages.dev. The repository Actions secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are configured. The Pages deployment does not switch the Floot domain or alter Supabase Auth redirects.

## Remaining release blockers

1. Outbound-fetch SSRF hardening: hostname allowlists reduce exposure but do not pin DNS results or fully prevent DNS rebinding/private-IP answers. Add deployment-level egress protection or robust DNS/IP validation with connection pinning before enabling public feed fetching on the new host.
2. Deployment verification: deployment #14 is successful; homepage, How it works, sign-in and signed-out admin gate passed a non-destructive browser smoke test. Still verify Pages Functions, authenticated admin UI, static assets and critical flows on the live independent host.
3. Supabase Auth redirects: add the final host URL to allowed redirect URLs alongside the current production callback after the preview URL is confirmed.
4. Browser push: rebuild using an Oportia-owned service worker and sender. The independent build avoids registering Floot's managed worker and reports browser push as temporarily unavailable.
5. End-to-end testing: verify sign-in, callback/password reset, saved opportunities, application tracking, admin review, source discovery, enrichment and publishing protections against the existing Supabase project on mobile.
6. Production cutover: only after all preceding gates pass. Keep Floot and existing Supabase authoritative until then.
