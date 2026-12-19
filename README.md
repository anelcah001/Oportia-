# Oportia

**Discover. Verify. Apply.**

Oportia is a mobile-first global opportunity discovery platform for scholarships, jobs, grants, fellowships, competitions and related programmes. Verified discovery loads in 60-record pages so members can progressively explore larger result sets.

## Production application

The current production application remains available at https://oportia.floot.app. Do not switch production traffic until the independent build and deployment have passed the checks below.

## Existing backend

The application uses the existing Supabase project in West EU/Ireland:
- Project reference: `cnmnhqeewmxyjcncmriu`
- Preserve this project and its data. Do not create a replacement database or run destructive migrations as part of the hosting migration.

## Critical publishing rule

Imported opportunities must remain pending/unverified drafts. Only an administrator may publish an opportunity after checking its source, deadline, eligibility and requirements and recording a public HTTPS evidence URL. Automated discovery or enrichment must never publish records.

## Safety and credentials

Never commit Supabase service-role keys, database passwords, access tokens, private credentials or user data. The frontend's Supabase URL and publishable key are public client configuration, not service-role credentials.

## Backup and migration status

**Backup is partial; independent deployment is not ready.**

The current repository contains core pages, shared components, Supabase helper code, discovery/enrichment endpoints and supporting utilities. It does not yet contain the complete original project source. In particular, the required package manifest, lockfile, framework/build configuration and remaining application files still need to be recovered from the existing Floot project.

See [the independence audit](docs/INDEPENDENCE_AUDIT_2026-12-17.md) for the reviewed architecture, risks and execution order. See the [independent build blueprint](docs/INDEPENDENT_BUILD_BLUEPRINT.md) for the recovered page map, API contracts, configuration requirements and release gates. See the [source-level security review](docs/SECURITY_REVIEW_2026-12-18.md) for confirmed safeguards, deployment risks and required security acceptance tests. See the [matching rules](docs/MATCHING_RULES.md) for the personalised discovery scoring, country eligibility boundaries and regression coverage. See the [quality and release gates](docs/QUALITY_AND_RELEASE_GATES_2026-12-18.md) for completed fixes, known limitations and acceptance tests. See the [discovery pagination test plan](docs/DISCOVERY_PAGINATION_TEST_PLAN.md) for page behavior and manual acceptance scenarios. The admin review client also rejects stale conditional edits instead of showing a false save-success state; this does not yet make approval/rejection atomic.

## Independent runtime

A standalone Vite + React runtime and GitHub Actions build workflow are being assembled on the `independent-runtime` branch. See [the migration status and remaining release gates](docs/INDEPENDENT_RUNTIME_STATUS_2026-12-19.md). This branch is not production-ready until its clean install, lockfile, typecheck, build, API migration and Supabase redirect tests pass.

## Required release gates

1. Recover and verify the complete original source inventory.
2. Recover exact dependency versions, package manifest, lockfile and build configuration; do not guess them.
3. Run a clean install, typecheck, tests and production build.
4. Harden server-side URL fetches against private, loopback and link-local DNS targets and rebinds.
5. Verify Supabase Row Level Security, administrator authorization and Auth redirect allow-list for the new domain.
6. Test mobile layouts, registration, sign-in, saved items, applications, admin review, source discovery and publishing safeguards.
7. Only after all checks pass, switch the public domain/traffic. Keep the existing production site available until then.

## Operating rule

Do not claim a backup, build, test, migration or deployment is complete unless its result has been independently verified.
