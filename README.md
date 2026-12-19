# Oportia

**Discover. Verify. Apply.**

Oportia is a mobile-first global opportunity discovery platform for scholarships, jobs, grants, fellowships, competitions and related programmes.

## Production application

The current production application remains available at https://oportia.floot.app. Do not switch production traffic until the independent deployment and all release checks have passed.

## Independent runtime

The `independent-runtime` branch now contains a standalone Vite + React runtime, route map, PWA assets, Supabase client, and serverless adapters for discovery and enrichment.

The GitHub Actions workflow has completed a successful clean install, frontend type-check, runtime adapter tests, serverless adapter type-check, production build, and artifact upload. The generated `oportia-independent-dist` artifact is a build output, not a live deployment.

Configure the existing public Supabase client settings with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`; see `.env.example`. These are browser-visible public settings. Never put a service-role key or other privileged secret in frontend configuration.

## Hosting security defaults

Vercel and Cloudflare Pages configurations include baseline response headers: `nosniff`, clickjacking protection, a strict referrer policy, and disabled camera/microphone/geolocation permissions. These headers are defense-in-depth and do not replace server-side authorization, Supabase RLS, or outbound-fetch egress controls.

## Independent preview deployment

A manual Cloudflare Pages preview workflow is prepared at `.github/workflows/cloudflare-preview.yml`. It deploys only the `independent-runtime` branch to the `oportia` Pages project; it does not change the current Floot production site. Before it can run, create the Cloudflare Pages project named `oportia` and add the repository Actions secrets `CLOUDFLARE_API_TOKEN` (Pages edit/deploy permissions) and `CLOUDFLARE_ACCOUNT_ID`. Then run **Actions → Oportia Cloudflare Pages preview → Run workflow**. The workflow repeats all quality gates before deployment. The preview deployment still requires Supabase Auth redirect allow-list configuration and end-to-end verification before any production cutover. Do not put credentials in source files.

## Existing backend and data

The runtime continues to use the existing Supabase project in West EU/Ireland:
- Project reference: `cnmnhqeewmxyjcncmriu`
- Preserve this project and its data. Do not create a replacement database or run destructive migrations as part of the hosting migration.

## Critical publishing rule

Imported opportunities must remain pending/unverified drafts. Only an administrator may publish an opportunity after checking its source, deadline, eligibility and requirements and recording a public HTTPS evidence URL. Automated discovery or enrichment must never publish records.

## Remaining release blockers

- No independent hosting account is connected and no independent deployment has been made.
- Outbound fetches still need deployment-level egress protection against DNS rebinding and private-address resolution.
- Supabase RLS and Auth redirects must be tested against the new host with anonymous, member and admin accounts.
- Sign-in, callback/password reset, saved items, application tracking, admin review, discovery, enrichment and publishing safeguards need end-to-end preview testing.
- Browser push is temporarily unavailable until an Oportia-owned service worker and sender are implemented.

See [the independent runtime status](docs/INDEPENDENT_RUNTIME_STATUS_2026-12-19.md), [source-level security review](docs/SECURITY_REVIEW_2026-12-18.md), [quality and release gates](docs/QUALITY_AND_RELEASE_GATES_2026-12-18.md), and [matching rules](docs/MATCHING_RULES.md) for detailed architecture, safeguards and remaining acceptance tests.

## Operating rule

Do not claim a backup, build, test, migration or deployment is complete unless its result has been independently verified. Keep the existing Floot production site available until the independent replacement passes every release gate.
