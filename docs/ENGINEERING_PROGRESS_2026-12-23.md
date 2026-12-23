# Oportia engineering progress — 23 December 2026

## Current release decision

The live product remains https://oportia.floot.app. The independent repository work is not a production cutover. Keep the live site and existing Supabase project unchanged until authenticated member/admin acceptance, preview deployment checks, and rollback checks are complete.

## Current feature branch

- Repository: `anelcah001/Oportia-`
- Feature branch: `opportunity-intelligence-secure`
- Pull request: https://github.com/anelcah001/Oportia-/pull/5
- Base: `secure-egress-hardening`
- PR state: open and draft; not merged. The feature branch is now up to date with its secure base (0 commits behind); GitHub currently reports `mergeable: true` and `mergeable_state: unstable` while checks are pending.
- Latest head at this update: `6c3731bad5089339739df6b7434562dd9391a906` (includes a merge commit from the secure base).

## Verified CI

- Run `51421166037` completed successfully. All 12 build steps passed, including frontend type-check, runtime tests, serverless API type-check, production bundle, Pages SPA fallback, secure Node API container build, container smoke test and artifact upload.
- After parser hardening and regression tests, run `51422010503` passed type-check, runtime tests, serverless type-check, production build and Pages fallback validation, but was cancelled during the container build when a newer commit superseded it. The current merged-head CI run must finish all steps before the latest commit is treated as validated.

## Opportunity enrichment improvements

The admin-only official-page analysis extracts clearly labelled descriptions, explicit deadlines, eligibility, benefits/funding, and application requirements. It retains evidence excerpts for human review. Unknown values remain null; no detected deadline does not mean no deadline. Extracted values are not automatically written to opportunity records or published.

Additional parser hardening on this branch:
- Handles month-first dates such as `January 15, 2027`, day-first dates, and ISO dates when explicitly labelled as deadlines.
- Rejects invalid Unicode numeric entities safely instead of allowing malformed HTML entities to crash extraction.
- Adds regression tests for those cases.

The endpoint still requires a valid Supabase bearer session, administrator role, a pending opportunity linked to a configured official source, a matching official hostname, HTML content, bounded response size/time, and no redirects. The secure Node runtime supplies DNS-validated, address-pinned outbound HTTPS transport.

## Security and data boundaries

- PR #2 contains the DNS-pinned outbound transport and gateway-secret boundary. Its own CI run completed successfully earlier; PR #2 remains a separate draft based on `independent-runtime`.
- PR #5 is based on the secure egress branch, not the older independent-runtime branch.
- Do not merge the older PR #4; it was closed because it used the wrong base.
- No production opportunity rows were changed by this feature work.
- No auto-publishing, fabricated facts, bulk edits, destructive migrations, or Supabase project replacement.
- The Supabase publishable key is a public client key; never place a service-role key in browser code, Git, logs, or documentation.

## Remaining release gates

1. Confirm the latest PR #5 CI run is fully successful.
2. Deploy a preview using the existing free GitHub Actions/Cloudflare path, without switching production.
3. Run signed-out, ordinary-member and admin acceptance tests against the preview and existing Supabase project.
4. Verify sign-up, sign-in, callback, password reset, saved opportunities, application tracking, source discovery, enrichment, approval/rejection, and all public privacy boundaries.
5. Test on a real Android browser and verify PWA install/offline behavior.
6. Add the final preview URL to Supabase Auth redirects only after confirming the exact host; keep the Floot callback.
7. Only after all gates pass, plan a guarded production promotion with a tested rollback to Floot.

## Cost constraint

Use GitHub Actions, existing Supabase resources, and free hosting paths only. Do not require paid browser automation, a TinyFish top-up, a paid hosting upgrade, or a new subscription. If an account-dashboard action cannot be performed through the available connected tools, document the exact manual step instead of pretending it was completed.


## Completion-first release audit — 23 December 2026

### Latest independent preview (separate from this draft PR)
- Deployed branch: `independent-runtime`, commit `7689ca5aff0e98372ed35564cc6f3d153a95bd13`.
- GitHub Actions independent build run `51152204262`: successful. Frontend type-check, runtime adapter tests, serverless type-check, production bundle, Pages fallback and artifact upload all passed.
- Cloudflare Pages preview deployment run `51152204385`: successful. Preview host: https://independent-runtime.oportia-1zg.pages.dev.
- This confirms build and deployment, not signed-in member/admin workflows.

### Fresh read-only Supabase audit
- Project status: `ACTIVE_HEALTHY`, region `eu-west-1`.
- Opportunities: 470 total; 453 pending; zero verified and published; 367 past deadline; all 470 missing eligibility and application-requirements text; 17 missing application URLs.
- Sources: 19 total; 18 active; 3 active sources have feed/API URLs; 16 active sources have never been checked.
- RLS is enabled on all 11 public application tables. Policy review shows user-owned profile, saved-item, application and push-subscription policies, and admin-only management policies for sources, opportunity review, verification, guides and reports.
- An actual read-only query executed as role `anon` returned zero visible rows for opportunities, news and profiles. This is consistent with the current zero-public-listing state, not a successful public opportunity feed.
- Supabase issues check reports one warning: leaked-password protection disabled. No health or performance warnings were returned.

### Release blockers — do not skip
1. **Catalogue readiness:** no public verified opportunities; the current public board is intentionally empty. Do not bulk-publish or invent missing eligibility/requirements.
2. **Authenticated acceptance:** no verified sign-up/email confirmation, sign-in/reset, member save/application/profile, two-member isolation, or admin discovery/enrichment/review test has been completed on the current Pages preview.
3. **Egress decision:** deployed `independent-runtime` Pages functions currently call the discovery/enrichment handlers directly. The DNS-pinned Node gateway is implemented on the separate `secure-egress-hardening` branch / PR #2, but has not been deployed or configured. Its Pages proxy fails closed until a Node API origin and shared secret are set. The `render.yaml` preview service is free-tier, but creating/configuring that service and setting matching Cloudflare environment secrets still requires account-dashboard access. Do not claim this hardened gateway is live.
4. **Production:** no custom domain cutover; keep https://oportia.floot.app as the production fallback. The guarded Cloudflare production promotion workflow has not been run.
5. **Auth configuration:** the Supabase Auth redirect allow-list for the final Pages host has not been confirmed. Preserve the Floot callback.
6. **Notifications:** browser push remains deferred pending an Oportia-owned sender/service-worker deployment.

### Workstream decision
Stop expanding optional features. Finish in this order: (a) deploy and verify the secure egress path, or document and pass Oportia-specific Cloudflare egress negative tests; (b) run signed-out/member/admin acceptance on the preview; (c) manually verify and publish a small first batch of current opportunities; (d) mobile QA and Auth redirects; (e) guarded production promotion and rollback test.

The latest feature PR #5 is still draft and is not the deployed `independent-runtime` branch. Its latest head `dfa1ee26fab8143cc66afc8537f7e7d047cdb6b1` has fresh CI runs pending/in progress. Do not merge it until the latest checks complete and its runtime/deployment target is explicitly chosen.


## Independent preview validation — follow-up audit (23 December 2026)

### CI and deployment recheck
- PR #5 head `f97edf23587b15f365d2e2b0c2ab59c9864bbeb2`: CI run `51423494037` completed successfully; all build, runtime, serverless, production-bundle, Pages fallback, secure Node container and container smoke-test steps passed.
- The subsequent independent-build run `51423506128` for the same feature head also completed successfully.
- PR #5 remains open, draft and unmerged; PR #2 remains open, draft and unmerged. Do not merge either until deployment and authenticated acceptance are completed.
- Independent Pages deployment run `51152204385` completed its deploy job successfully against `independent-runtime` at `7689ca5aff0e98372ed35564cc6f3d153a95bd13`.
- The preview URL could not be fetched from the current validation environment, so no claim is made that browser-rendered routes or live interactions were manually exercised.

### Corrected database state and policy checks
- The earlier audit's “453 pending” wording was imprecise: the actual database status values are 453 `draft` and 17 `archived`; there are zero `published` rows. All 453 drafts remain unpublished.
- Of the 453 drafts, 366 have past application deadlines; all 453 are missing eligibility and application-requirements text. No records were changed.
- Sources: 19 total, 18 active, only 3 active sources have feed URLs, and 16 active sources have never been checked.
- RLS is enabled on all 12 public tables (the earlier “11 tables” count omitted one table).
- Policy expressions were inspected: opportunity reads are limited to published + publication_status published + verification_status verified (or admin); profile reads/updates are self-only; saved opportunities and user applications are constrained to the authenticated user's own user_id; opportunity/news write policies require admin role.
- A read-only query under the `anon` role returned zero visible rows for opportunities, news and profiles. This is expected for the empty public catalogue and private profiles.
- Supabase project remains `ACTIVE_HEALTHY`. One security warning remains: leaked-password protection is disabled.

### Independent release verdict
**Build/deploy: PASS. Database RLS structure: PASS by policy inspection. Public catalogue readiness: FAIL (zero published opportunities). Live browser and authenticated user journeys: NOT TESTED. Secure egress gateway: NOT DEPLOYED. Production cutover: NOT APPROVED.**

The independent Pages workflow deploys the `independent-runtime` branch, whose current Pages functions still call the discovery/enrichment handlers directly. PR #2's DNS-pinned Node gateway is separate and not deployed. The preview workflow does not configure the Node API origin/secret. Do not claim end-to-end source-fetch safety until the Node service is created, configured, and tested through Pages.

### Next completion actions
1. Obtain one-time account-dashboard access to create the free Render blueprint service and configure the shared secret privately in Render and Cloudflare Pages preview settings. Never send the secret in chat or commit it.
2. Test `/healthz`, Pages-to-Node proxy, trusted-source fetching, mixed public/private DNS rejection, redirects and failure-closed behavior.
3. Complete signed-out, member, two-member-isolation and admin journeys on the preview; include sign-up, email callback, password reset, saved items, applications, discovery, enrichment and review.
4. Verify current opportunities against their official sources, repair missing eligibility/requirements, archive expired records as appropriate, then publish only a small verified batch.
5. Complete Android browser/PWA checks and confirm Supabase Auth redirect URLs. Keep Floot live until guarded promotion and rollback are both proven.

No production database rows, production domains, secrets or deployment targets were changed during this audit.
