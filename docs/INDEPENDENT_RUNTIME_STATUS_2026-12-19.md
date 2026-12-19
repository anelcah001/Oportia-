# Oportia independent runtime — 19 December 2026

## What this branch establishes

This branch creates a standalone browser runtime around the recovered Oportia React application:

- Vite + React 19 entry point and build configuration.
- Explicit React Router route map for discovery, opportunity details, authentication, member pages, newsroom and admin pages.
- Global React Query, theme, tooltip and toast providers retained from the source project.
- Public PWA manifest and local Oportia icon; no manifest dependency on Floot's asset CDN.
- Existing Supabase project retained. The browser client accepts `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, with the current public project values as fallbacks.
- GitHub Actions workflow installs dependencies, type-checks and builds the application on pushes and pull requests.

## Source recovery

The branch was compared against the current Floot project inventory. All non-example runtime source paths returned by that inventory are now represented in the GitHub branch, including the previously absent shared Tooltip/Toaster/Toggle components, page styles/layouts and public static files. Example/demo components and development-only Floot metadata are intentionally not copied into the independent runtime.

## Important distinction about dependencies

Floot exposes the resolved application dependency map but does not expose the original package manifest, lockfile or the Vite toolchain. Runtime dependency versions were copied from the exposed map. Vite, its React plugin and TypeScript are explicitly selected replacement build tools, not claimed to be recovered original versions.

A committed npm lockfile still needs to be generated from a successful clean install. Until that lockfile is committed and the CI typecheck/build pass, the runtime is a migration scaffold — not a certified production build.

## Hosting and migration safeguards

- Do not switch the live Oportia URL yet. Floot remains the current production host.
- Do not create a new Supabase project, migrate/delete data or change existing tables.
- Keep the existing Supabase Auth redirect allow-list intact until the replacement host URL is known; then add the new URL alongside the current production callback.
- The current Supabase publishable key is a public browser key, not a service-role secret. Never add a service-role key to this repository or build environment.
- Imported opportunities must remain pending/unverified. Only the existing human admin verification workflow may publish them.
- The current build workflow is validation only. It does not deploy or switch production traffic.

## Next gates

1. Resolve every CI dependency-install, TypeScript and production-build failure.
2. Commit a generated npm lockfile and change CI to `npm ci`.
3. Add runtime-safe server endpoints for discovery/enrichment. The existing Floot `/_api/discover` and `/_api/enrich` handlers are not automatically hosted by Vite static output; preserve their bearer-token and admin-role checks when porting them.
4. Harden outbound server-side fetches against DNS resolution to private, loopback and link-local addresses.
5. Configure a free independent static host and SPA fallback; add its domain to Supabase Auth redirects.
6. Test sign-in, callback/password reset, saved opportunities, application tracking, admin review, discovery and publishing protections against the existing Supabase project.
7. Switch traffic only after all gates pass.
