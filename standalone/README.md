# Standalone extraction workspace

This directory is the first extraction layer for moving Oportia away from Floot without touching the live app or the Supabase project.

## Added
- `StandaloneRouter.tsx`: explicit React Router mapping for all 19 current public page routes.
- `StandaloneProviders.tsx`: recreates the app-wide Query, theme, tooltip, scroll-to-hash and toast providers.

## Intentionally not wired yet
- There is no package manifest, lockfile or Vite build configuration in this branch yet.
- Push listeners are not mounted because the current push client depends on Floot's service worker, VAPID setup and native delivery integration. The profile push controls must be migrated before notifications can be called independent.
- The two admin endpoints still need a standalone HTTP adapter and deployment target.

## Safety
This is an isolated migration branch. Do not merge it into the live branch or change production until the standalone build, Supabase auth, admin checks, tests and device acceptance checks pass.
