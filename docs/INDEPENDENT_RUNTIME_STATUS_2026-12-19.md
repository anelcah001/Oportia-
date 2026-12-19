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
- Discovery and enrichment endpoints use a shared 1 MiB byte-limited request reader, including streamed-byte checks and HTTP 413 handling.
- Vercel adapter rejects non-POST requests and caps request bodies; Cloudflare Pages exposes POST handlers for the same endpoints.
- Discovery is restricted to the linked source homepage or explicitly approved API hosts. Enrichment is restricted to the linked source hostname and refuses redirects.
- Imported records remain draft and pending; discovery does not publish opportunities.

## Source recovery and dependency notes

The branch was compared against the current Floot project inventory. Runtime source paths returned by that inventory are represented in the GitHub branch, including shared UI components, page styles/layouts and public static files. Example/demo components and development-only Floot metadata are intentionally excluded.

Floot exposed the resolved application dependency map but not the original package manifest, lockfile or Vite toolchain. Runtime dependency versions were copied from the exposed map; Vite, its React plugin and TypeScript are selected replacement build tools. A lockfile is committed and CI uses npm ci.

## Validation status

GitHub Actions run #102 (19 December 2026, commit a0c626b2a507fe24993fa11003b87d4b2d2305c2) completed successfully. The workflow passed npm clean install, frontend type-check, standalone runtime/API adapter tests, serverless API type-check, production bundle build, Pages fallback generation and build artifact upload.

The artifact is a build output, not a live deployment. This verifies the reproducible build scaffold, not production readiness.

## Existing Supabase verification

The existing Supabase project was confirmed active and healthy in West EU. The public schema has 11 application tables, and RLS is enabled on all 11. A read-only policy review confirmed broad public-read restrictions for published/verified opportunities and published news, owner-scoped profile/member records, and administrative role checks. This was not an end-to-end authorization test. No Supabase Edge Functions currently exist.

The Supabase security advisor reported one warning: leaked-password protection is disabled. No Auth setting, database policy or production data was changed during the audit.

## Hosting and migration safeguards

- Do not switch the live Oportia URL yet. https://oportia.floot.app remains current production.
- Do not create a new Supabase project, migrate/delete data or change existing tables.
- Keep the existing Supabase Auth redirect allow-list intact until the replacement host URL is known; then add the new URL alongside the current production callback.
- The current Supabase publishable key is a public browser key, not a service-role secret. Never add a service-role key to this repository or build environment.
- Imported opportunities must remain pending/unverified. Only the human admin verification workflow may publish them.
- The default build workflow is validation-only and uploads oportia-independent-dist.
- A separate manual Cloudflare Pages preview workflow deploys the independent-runtime branch to a preview branch of the oportia Pages project after running the full gates. It requires repository Actions secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, plus a pre-created Pages project. Those account-side prerequisites are not connected here. It does not deploy to the production branch or switch live traffic.

## Remaining release blockers

1. Outbound-fetch SSRF hardening: hostname allowlists reduce exposure but do not pin DNS results or fully prevent DNS rebinding/private-IP answers. Add deployment-level egress protection or robust DNS/IP validation with connection pinning before enabling public feed fetching on the new host.
2. Cloudflare preview: create the Pages project oportia, configure the two repository Actions secrets, run the manual preview workflow, and verify Pages Functions and static assets.
3. Supabase Auth redirects: add the final host URL to allowed redirect URLs alongside the current production callback after the preview URL is confirmed.
4. Browser push: rebuild using an Oportia-owned service worker and sender. The independent build avoids registering Floot's managed worker and reports browser push as temporarily unavailable.
5. End-to-end testing: verify sign-in, callback/password reset, saved opportunities, application tracking, admin review, source discovery, enrichment and publishing protections against the existing Supabase project on mobile.
6. Production cutover: only after all preceding gates pass. Keep Floot and existing Supabase authoritative until then.
