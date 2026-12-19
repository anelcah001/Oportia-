# Oportia independence status — 19 December 2026

## Executive status

**Not yet independent. Do not switch production today unless every release gate is actually passed.** The goal is to remove permanent dependence on Floot while preserving the existing production site and Supabase data. This report records what was verified today and separates it from work that remains.

## Live source inventory comparison

A fresh read-only inventory was taken from the Floot project and compared with the GitHub default branch.

- Floot project inventory: 245 listed paths.
- GitHub repository tree: 156 files.
- Paths in the Floot inventory absent from GitHub: 105.
- Many missing paths are examples, editor-only metadata or empty page wrappers; the raw missing count is not a count of production blockers.
- Runtime-relevant missing items include shared UI components (Toaster, Toggle, ToggleGroup, Tooltip), some page styles/layout wrappers, and static web assets.
- Floot's exact installed dependency map exists at `static/__dev/dependencies.json` in the source project, but this is not a replacement for the original app's package manifest and lockfile.

## Important architecture finding

The Floot project is organized around Floot-managed React/TypeScript pages, helpers, components and serverless endpoints. The GitHub backup contains those source patterns, but it does not currently contain a reproducible standalone package manifest, lockfile, framework/build configuration or CI workflow. Do not assume that creating a generic Next.js manifest or guessing package versions will make this source build. First identify the exact original runtime and supported migration path.

## Confirmed product safeguards

- Existing production remains at https://oportia.floot.app until a replacement is verified.
- Preserve the existing Supabase project and its data; no replacement database and no destructive migration.
- Imported opportunities stay pending/unverified until human admin review.
- Publishing requires source, deadline, eligibility and requirements checks plus public HTTPS evidence.
- No service-role key, database password, access token or private credential belongs in GitHub or client code.

## Work completed / verified in the repository

- Core opportunity, member, admin, news and auth page source is present.
- Discovery and enrichment endpoint source is present.
- Supabase client/helper source is present.
- Matching, date, URL validation, publication and pagination tests/specifications are present.
- Independence blueprint, source recovery gap report, security review, matching rules and quality/release gate documents are present.
- Recent commits improve evidence requirements, pagination safeguards and stale admin-edit handling.

## Remaining blockers

1. Recover the exact original framework/build configuration, package manifest and lockfile.
2. Recover the remaining runtime source/assets from the original project and verify imports and route coverage.
3. Establish a standalone development/build environment without inventing dependency versions.
4. Add server-side egress protection that blocks DNS answers resolving to loopback, private, link-local, metadata and other internal networks; reject unsafe redirects.
5. Verify live Supabase RLS and grants with anonymous, ordinary-member and administrator accounts.
6. Configure the new domain's Supabase Auth redirect allow-list.
7. Run clean install, typecheck, full tests, production build and mobile/browser acceptance tests.
8. Deploy a preview, verify it end-to-end, and only then switch production traffic.

## Today's execution rule

Do not publish a partial backup as a replacement. Do not disable or unpublish Floot production. Do not change or migrate Supabase data. Do not claim independence until the standalone app has built, deployed, passed the acceptance tests and can operate without Floot services.

## Immediate next action

Recover and document the exact runtime/build configuration and complete runtime source inventory. If the original project cannot export its build configuration, treat that as a migration/reconstruction task and validate the reconstructed app with a clean build before proceeding.
