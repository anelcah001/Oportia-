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
