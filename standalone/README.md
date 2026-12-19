# Standalone extraction workspace

This directory is the first extraction layer for moving Oportia away from Floot without touching the live app or the Supabase project.

## Added
- `StandaloneRouter.tsx`: explicit React Router mapping for all 18 current public page routes.
- `StandaloneProviders.tsx`: recreates the app-wide Query, theme, tooltip, scroll-to-hash and toast providers.
- `main.tsx` and `index.html`: Vite browser entry point.
- `vite.config.ts`: Vite build and same-origin API proxy configuration.

## Root runtime
- `package.json`: initial dependency and script manifest based on the Floot-resolved dependency map.
- `server.ts`: Node adapter for the two existing admin endpoints and static SPA hosting.
- `scripts/dev.mjs`: cross-platform launcher for the frontend and API server.
- `public/`: independent PWA manifest, icon and robots policy.
- `.github/workflows/standalone-ci.yml`: generates the first npm lockfile and checks the standalone build.

## Intentionally not wired yet
- Push notifications are temporarily paused in the standalone profile until the Floot-managed service worker, VAPID key and delivery path are replaced. Existing saved subscriptions are not deleted.
- The standalone preview has not yet been deployed to an independent host.
- Supabase RLS, email confirmation/password reset redirects and admin behavior still need end-to-end tests on the new origin.

## Safety
This is an isolated migration branch. Do not merge it into the live branch or change production until the standalone build, Supabase auth, admin checks, tests and device acceptance checks pass.
