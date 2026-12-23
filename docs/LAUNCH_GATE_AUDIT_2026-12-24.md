# Oportia launch-gate audit — 24 December 2026

## Decision

**Do not cut over public production traffic yet.** Keep https://oportia.floot.app as the production service and keep the independent Cloudflare Pages deployment as the launch candidate until the gates below are closed.

This audit is based on the current `independent-runtime` branch, GitHub Actions records, read-only Supabase queries and official-source checks. It does not claim a private authenticated browser session was independently exercised.

## Verified engineering baseline

- Current `independent-runtime` head at audit time: `7689ca5aff0e98372ed35564cc6f3d153a95bd13`.
- Independent build run `51152204262`: successful. Install, type-check, 34 runtime tests, serverless type-check, production build, Pages fallback and artifact upload all passed.
- Cloudflare Pages preview deployment run `51152204385`: successful. Install, type-check, runtime tests, serverless type-check, build, Pages fallback and Cloudflare deploy all passed.
- Latest feature-branch validation run `51424085437` for PR #5: successful, including Node container smoke test. This does not mean PR #5 is deployed.
- Supabase project `cnmnhqeewmxyjcncmriu`: `ACTIVE_HEALTHY`, Postgres 17, region `eu-west-1`.
- All 12 inspected public tables have RLS enabled.
- Owner-only RLS policies exist for profiles, saved opportunities and user applications. Profile update policies constrain the owner; saved/application read, insert, update and delete policies bind rows to `auth.uid()`.
- The application code includes profile editing, saved opportunities and a six-state application tracker with private notes.

## Live catalogue and persistence snapshot

Read-only aggregate query against the connected Supabase project returned:

| Metric | Current result |
|---|---:|
| Opportunity records | 470 |
| Pending draft imports | 453 |
| Archived/rejected records | 17 |
| Verified and published opportunities | 0 |
| Pending records with future deadlines at query time | 84 |
| Pending records with eligibility populated | 0 |
| Pending records with application requirements populated | 0 |
| Pending records with application URL populated | 453 |
| Published newsroom items | 0 |
| Saved-opportunity rows in this database | 0 |
| Application-tracker rows in this database | 0 |

The empty saved/application tables mean persistence has not been demonstrated by the current database snapshot. If the preview is configured with a different `VITE_SUPABASE_URL`, verify that target project before treating device checks as end-to-end acceptance. Do not create fake records or seed personal data to make the counts look healthy.

The public catalogue must remain empty rather than display unverified or expired records. The first launch batch needs manual source, deadline, eligibility and requirements review, with an official HTTPS evidence URL for each record.

One candidate from the current pending queue, UN Careers Job Opening 283933 (Information Systems Officer, P-3), has an official page showing a 25 December 2026 deadline. This is only a research candidate; its full eligibility and requirements have not been captured in this audit, so it must not be published based on the deadline alone. Official source: https://careers.un.org/jobSearchDescription/283933

## Remaining launch gates

### P0 — catalogue and real user journey
1. Verify the exact Supabase project used by the deployed preview.
2. Manually review a small first batch from official pages. Capture complete eligibility, requirements, benefits where stated, deadline, application route and evidence URL.
3. Keep each listing pending until the admin verification workflow has checked all required facts and the official source is still open.
4. Run authenticated acceptance tests for sign-up/email confirmation, sign-in, profile save, save/unsave, application create/update/notes/delete, password recovery and sign-out.
5. Verify that saved/application rows persist in the same Supabase project used by the preview and that two different member accounts cannot read or modify each other's rows.

### P0 — auth, deployment and security
1. Confirm Supabase Auth redirect allow-list includes the exact preview origin and callback path; preserve the existing Floot callback.
2. Confirm the Cloudflare Pages project is serving the `independent-runtime` branch preview and identify which branch backs the project root host.
3. Complete controlled deployed negative tests for private/reserved destination blocking and redirect rejection on the Pages Functions.
4. Re-run the Supabase Security Advisor after reviewing the remaining leaked-password-protection warning. It is currently reported as disabled; do not claim it is fixed.
5. Test administrator-only review/discovery/enrichment and verify non-admin denial.

### P1 — launch operations
1. Test mobile layouts, loading/error/empty states and slow connections on a real device.
2. Publish a small set of reviewed opportunities and one sourced newsroom item only after editorial/admin approval.
3. Confirm privacy, terms, contact/support, backup and incident/rollback procedures.
4. Decide explicitly whether browser push is deferred; the independent runtime currently defers push until an Oportia-owned service worker and secure sender exist.
5. Confirm custom-domain DNS/TLS and production deployment ownership before cutover.

## Branch and deployment safety

- Keep PR #2 (DNS-pinned Node gateway) and PR #5 (official-page enrichment on that Node branch) unmerged for now. PR #2 requires a separate Node service and Cloudflare secrets; it is not the active Pages Functions deployment path.
- Do not merge PR #5 independently of its base.
- Keep the older standalone migration PR #1 unmerged pending its own review.
- The Cloudflare production workflow is manual and requires the exact confirmation phrase. Do not trigger it until all P0 gates pass.
- Preserve the existing Supabase project and the Floot production fallback. Do not auto-publish imported records.

## Release posture

The independent runtime is buildable and has a successful Cloudflare preview deployment. It is **not yet launch-ready as a public opportunities service** because there are zero verified listings, authenticated persistence is not evidenced by the current database snapshot, and auth/security/deployment acceptance gates remain open.
