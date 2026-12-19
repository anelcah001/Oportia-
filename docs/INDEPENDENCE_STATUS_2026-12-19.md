# Oportia independence status — 19 December 2026

## Executive status

**Oportia is not yet independent. Do not switch production until a standalone build and deployment pass the release gates.** The goal is to remove permanent dependence on Floot while preserving the existing production site and the existing Supabase project/data.

## Current production and account constraints

- The public production site remains https://oportia.floot.app.
- The owner account is on Floot's free plan. The current native-build allowance is exhausted (2 of 2 used; resets 1 January 2027).
- Published-source download/comparison is not available on this free plan. Source recovery is still possible through the project's readable source inventory.
- The live release was published 16 December 2026. The latest native build is older (7 December 2026), so it must not be treated as a build of the latest saved source.
- Do not unpublish or overwrite the live app during migration.

## Source recovery — latest verified comparison

A fresh read-only inventory was compared with the GitHub default branch.

- Floot inventory: 245 listed paths.
- GitHub default branch: 172 tracked files.
- 85 listed Floot paths are not tracked in GitHub.
- Classification of those 85 paths: component example files, two test/spec files, development/editor-only metadata and notes, plus empty page wrapper/style files. The non-empty production page, component, helper and endpoint source paths are present in GitHub.
- The earlier apparent missing production UI components (Toaster, Toggle, ToggleGroup and Tooltip) have since been recovered and are present in GitHub.
- Exact Floot dependency versions are recorded in the Floot project's `static/__dev/dependencies.json`; that file is editor metadata and is not a standalone package manifest or lockfile.

## Architecture and data findings

- The source is a Floot-managed React/TypeScript application using Floot's page, layout and serverless-endpoint conventions.
- The repository still has no `package.json`, lockfile, standalone framework/build configuration or CI workflow. A generic Next.js setup must not be assumed.
- The application code directly integrates with the existing Supabase project using its Supabase URL and publishable key. The frontend implements Supabase Auth session handling and uses Supabase REST endpoints for opportunities, profiles, saved items, applications, news and admin workflows.
- Floot's resource inventory separately reports a connected PostgreSQL resource exposed as `POSTGRESQL_DATABASE_CONNECTION_STRING`, plus push configuration. The resource listing alone does not prove that this Postgres connection is the same database as the Supabase project. Do not point Oportia at it or provision a replacement database without verifying its identity.
- The Floot-generated project note claiming there is no database/sign-in conflicts with the concrete source integration and connected PostgreSQL resource. Treat it as a generic/stale setup note, not proof that Supabase is absent. Do not add Floot Auth or a Floot-managed database; that would create a second identity/data system.
- The discovery endpoint authenticates the caller against Supabase Auth and checks the profile role for admin access. Feed imports remain pending drafts; nothing is auto-published.

## Verification results

- Floot typecheck: clean for production code.
- Automated specs: 11 files passed, 0 failed (9 standard specs plus 2 hook specs).
- The typecheck skips spec and example files by default; those are covered by the test run where applicable.
- These checks validate the current Floot VM source, not an independent production build.

## Confirmed product safeguards

- Preserve the existing Supabase project and its data; no replacement database and no destructive migration.
- Imported opportunities stay pending/unverified until human admin review.
- Publishing requires source, deadline, eligibility and requirements checks plus public HTTPS evidence.
- No service-role key, database password, access token or private credential belongs in GitHub or client code.

## Remaining independence blockers

1. Reconstruct the standalone runtime: route mapping, global providers, CSS/module handling, endpoint routing and required build scripts.
2. Add a pinned package manifest and lockfile from the exact dependency map, resolving the correct supported versions and runtime.
3. Port the two server endpoints to a standalone server/runtime while retaining Supabase Auth role checks and existing Supabase data.
4. Add server-side egress protection that blocks DNS answers resolving to loopback, private, link-local, metadata and other internal networks; reject unsafe redirects.
5. Verify live Supabase RLS and grants with anonymous, ordinary-member and administrator accounts.
6. Configure the new domain's Supabase Auth redirect allow-list.
7. Run clean install, typecheck, full tests, production build and mobile/browser acceptance tests outside Floot.
8. Deploy a preview, verify it end-to-end, and only then switch production traffic.

## Today's execution rule

Do not publish a partial backup as a replacement. Do not disable or unpublish Floot production. Do not change or migrate Supabase data. Do not claim independence until the standalone app has built, deployed, passed acceptance tests and can operate without Floot services.

## Immediate next action

Build a reproducible standalone runtime from the recovered React/TypeScript source and pinned dependencies. Start with a route/layout manifest and a clean local build; keep the live app and Supabase untouched.
