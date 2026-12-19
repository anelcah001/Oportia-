# Oportia independence status — 19 December 2026

## Executive status

**Oportia is not yet independent in production.** A separate standalone extraction branch now builds successfully and has a portable Docker image. The live Floot site remains unchanged. Do not switch production until an independent deployment and end-to-end acceptance tests pass.

## Current production and account constraints

- The public production site remains https://oportia.floot.app.
- The owner account is on Floot's free plan. The current native-build allowance is exhausted (2 of 2 used; resets 1 January 2027).
- Published-source download/comparison is not available on this free plan. Source recovery was completed through the project's readable source inventory.
- The live release was published 16 December 2026. The latest native build is older (7 December 2026), so it must not be treated as a build of the latest saved source.
- Do not unpublish or overwrite the live app during migration.

## Source recovery — latest verified comparison

A fresh read-only inventory was compared with the GitHub default branch.

- Floot inventory: 245 listed paths.
- GitHub default branch: 172 tracked files.
- 85 listed Floot paths are not tracked in GitHub.
- Classification of those 85 paths: component example files, two test/spec files, development/editor-only metadata and notes, plus empty page wrapper/style files. The non-empty production page, component, helper and endpoint source paths are present in GitHub.
- The earlier missing production UI components (Toaster, Toggle, ToggleGroup and Tooltip) have since been recovered and are present in GitHub.
- Exact Floot dependency versions are recorded in the Floot project's `static/__dev/dependencies.json`; this is editor metadata, not a standalone package manifest or lockfile.

## Data and architecture findings

- The source is a Floot-managed React/TypeScript application using Floot's page, layout and serverless-endpoint conventions.
- The source directly integrates with the existing Supabase project using its Supabase URL and publishable key. The frontend implements Supabase Auth session handling and uses Supabase REST endpoints for application data.
- Floot's resource inventory separately reports a connected PostgreSQL resource exposed as `POSTGRESQL_DATABASE_CONNECTION_STRING`, plus push configuration. The resource listing alone does not prove that this Postgres connection is the same database as the Supabase project. Do not point Oportia at it or provision a replacement database without verifying its identity.
- A Floot-generated project note claiming there is no database/sign-in conflicts with the concrete source integration and connected PostgreSQL resource. Treat it as a generic/stale setup note, not proof that Supabase is absent. Do not add Floot Auth or a Floot-managed database.
- The discovery endpoint authenticates the caller against Supabase Auth and checks the profile role for admin access. Feed imports remain pending drafts; nothing is auto-published.
- The existing Supabase project has been verified as `cnmnhqeewmxyjcncmriu` (Oportia, active/healthy, eu-west-1); the source's Supabase URL points to this same project.
- RLS is enabled on all 11 checked core tables. The profile self-update policy is paired with two enabled SECURITY DEFINER triggers that reject role changes unless the caller is already an administrator; both trigger functions use an empty search_path. No role policy or data changes were made.
- Supabase's security advisor reports one warning: leaked-password protection is disabled. Enable it in Supabase Auth password security before production. Table-level grants are broad, although RLS policies currently constrain row access; least-privilege grants should be considered in a separate tested migration.

## Standalone migration branch

Repository: `anelcah001/Oportia-`  
Branch: `standalone-migration`

The branch now contains:
- An explicit React Router route map and global provider wrapper.
- A Vite + React standalone browser build.
- A Node HTTP adapter for the existing discovery and enrichment admin endpoints.
- A pinned dependency manifest and committed npm lockfile.
- Independent PWA manifest, icon and robots policy.
- A portable multi-stage Dockerfile and a free Render preview blueprint.
- A DNS-pinned HTTPS fetch wrapper that validates all DNS answers, blocks private/reserved/cloud-metadata ranges, pins the connection to the checked IP and revalidates redirects; regression tests have been added and are awaiting CI.
- CI checks for clean install, TypeScript, production build, HTTP smoke tests, Docker image build and Docker container startup.

Source-export cleanup: 21 CSS files in the migration branch had stray line-number text appended to their source. Those lines have been removed; the live/main branch remains untouched.

## Verification results

Current standalone CI run:
- Clean install from committed lockfile: passed.
- TypeScript typecheck: passed.
- Vite production build: passed.
- HTTP smoke tests for homepage, sign-in route, manifest, icon, health check and admin API route: passed.
- Docker image build: passed.
- npm audit during install: 0 reported vulnerabilities.

The built Docker container was started in CI and passed health-check and sign-in-route smoke tests.

These checks validate the standalone build and local HTTP behavior; they do not yet validate a deployed host, Supabase authentication redirects, RLS or mobile device behavior.

## Floot-specific functionality to replace

- Push registration currently uses `/floot-push-sw.js`, Floot-managed VAPID configuration and Floot's native delivery integration. The standalone branch temporarily pauses profile push controls and does not mount Floot push listeners. Existing `push_subscriptions` rows are not deleted.
- Native notifications expect Capacitor/Firebase Messaging or Capacitor Push Notifications globals. Independent Android/iOS packaging needs its own Capacitor setup and Firebase/APNs configuration.
- Current preview, hosting, endpoint execution and native packaging are Floot-hosted. The replacement must provide independent web hosting, API hosting, deployment pipeline and mobile packaging.

## Remaining independence blockers

1. Deploy the migration branch to an independent preview host.
2. Configure the new host's environment and add its origin to Supabase Auth redirect allow-lists.
3. Complete live anonymous/member/admin access tests, review broad table-level grants, and enable Supabase leaked-password protection.
4. Pass the new DNS-pinned outbound-fetch implementation and its regression tests in CI; add live redirect/DNS integration tests before public preview.
5. Replace the Floot push service worker/VAPID/delivery path before restoring notifications.
6. Configure independent Android/iOS packaging and verify the app on physical devices.
7. Run end-to-end acceptance tests for registration, email confirmation, password reset, admin review, discovery imports, publishing safeguards, saved opportunities and applications.
8. Only after acceptance, switch production traffic and retain Floot as rollback until stable.

## Hosting constraint

A free Render web service is available for an independent preview, but Render's free instances sleep after 15 minutes idle and may take about a minute to wake. Render documents this tier for testing/hobby use, not production reliability. Use it for preview only unless the service is upgraded or a more reliable host is selected.

## Safety rules

- Preserve the existing Supabase project and its data; no replacement database and no destructive migration.
- Imported opportunities stay pending/unverified until human admin review.
- Publishing requires source, deadline, eligibility and requirements checks plus public HTTPS evidence.
- No service-role key, database password, access token or private credential belongs in GitHub or client code.
- Do not switch production until the independent app has deployed, passed acceptance tests and operates without Floot services.

## Immediate next action

Finish the Docker container runtime test, connect an independent hosting account for a preview deployment, and verify Supabase authentication on the preview origin.
