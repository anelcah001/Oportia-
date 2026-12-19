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

**The source recovery and first standalone build are complete on a separate migration branch; independent deployment is not ready yet.**

The `standalone-migration` branch contains the Vite + React browser build, Node API adapter, pinned dependencies and lockfile, Docker image, PWA assets and Render preview blueprint. Its CI has passed clean installation, TypeScript checking, production bundling, HTTP smoke tests, Docker image build and Docker container startup. The live `main` branch and production Floot site remain unchanged. Review the [draft standalone extraction PR](https://github.com/anelcah001/Oportia-/pull/1); it is intentionally not merged.

The existing Supabase project has been verified and preserved. RLS is enabled on all 11 checked core tables, and two active security-definer triggers protect administrator role changes. Supabase's security advisor still warns that leaked-password protection is disabled. Device notifications are temporarily paused in the standalone branch pending replacement of Floot's push service.

See the [19 December independence status](docs/INDEPENDENCE_STATUS_2026-12-19.md) for the latest verified inventory, build results, Supabase audit and remaining blockers. See [the independence audit](docs/INDEPENDENCE_AUDIT_2026-12-17.md) for the reviewed architecture, risks and execution order. See the [independent build blueprint](docs/INDEPENDENT_BUILD_BLUEPRINT.md) for the recovered page map, API contracts, configuration requirements and release gates. See the [source-level security review](docs/SECURITY_REVIEW_2026-12-18.md) for confirmed safeguards, deployment risks and required security acceptance tests. See the [matching rules](docs/MATCHING_RULES.md) for the personalised discovery scoring, country eligibility boundaries and regression coverage. See the [quality and release gates](docs/QUALITY_AND_RELEASE_GATES_2026-12-18.md) for completed fixes, known limitations and acceptance tests. See the [discovery pagination test plan](docs/DISCOVERY_PAGINATION_TEST_PLAN.md) for page behavior and manual acceptance scenarios. The admin review client also rejects stale conditional edits instead of showing a false save-success state; this does not yet make approval/rejection atomic.

## Required release gates

1. Deploy the standalone migration branch to an independent preview host.
2. Add the preview origin to Supabase Auth redirect allow-lists and test registration, email confirmation and password reset.
3. Harden server-side URL fetching against private, loopback, link-local, metadata and DNS-rebinding targets.
4. Complete anonymous/member/admin acceptance tests; enable leaked-password protection and review least-privilege table grants.
5. Replace Floot push service-worker/VAPID delivery and restore notifications only after testing.
6. Build and test independent Android/iOS packages on physical devices.
7. Only after all checks pass, switch public traffic. Keep Floot production available for rollback.

## Operating rule

Do not claim a backup, build, test, migration or deployment is complete unless its result has been independently verified.
