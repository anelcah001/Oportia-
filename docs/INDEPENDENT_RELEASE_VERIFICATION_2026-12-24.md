# Independent release verification — 24 December 2026

## Latest commit and automation

Commit `933cbc132b1248e5f9e0b0ad4ea708207780f05d` on `independent-runtime` passed both workflows:

- Build run `51438085159`: **success**. Dependencies, frontend type-check, standalone API adapter tests, serverless API type-check, production bundle, Pages SPA fallback and build artifact upload all completed successfully.
- Cloudflare preview run `51438085136`: **success**. Dependencies, frontend type-check, runtime adapter tests, serverless-function type-check, production bundle, Pages SPA fallback and Cloudflare Pages preview deployment all completed successfully.

Preview target: https://independent-runtime.oportia-1zg.pages.dev

This confirms that the latest commit was built and the preview deployment action completed. It does not prove authenticated flows or production cutover.

## Supabase project wiring

The independent client in `helpers/supabase.tsx` uses `VITE_SUPABASE_URL` when supplied and otherwise falls back to the existing project URL `https://cnmnhqeewmxyjcncmriu.supabase.co`. The publishable key is also browser-safe and has a fallback. No service-role key is used in this frontend file.

The preview workflow does not set `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` inline. Therefore, unless the Cloudflare build environment supplies overrides, the built client falls back to the same existing Supabase project `cnmnhqeewmxyjcncmriu`. The project reference is not a secret.

## New catalogue review finding

A fresh read-only query confirms 453 `draft` / `pending` records, 84 with a future stored deadline at query time, and zero records with eligibility or application requirements populated. There are still zero verified-and-published opportunities.

A notable discrepancy was found for UN Careers Job Opening 283933 (Information Systems Officer, P-3):
- The official UN Careers search result shows a deadline of **25 December 2026**.
- The pending database row stores `2026-12-27 04:59:59+00`, which corresponds to a later local deadline than the official page indicates.
- The row still has no eligibility or application-requirements text.

Official page: https://careers.un.org/jobSearchDescription/283933

This is exactly why pending feed dates must not be treated as verified. Keep this record and all other imports unpublished until the official page is checked and the deadline discrepancy is corrected through the normal admin review workflow. No database records were changed by this audit.

## Release decision

**Continue preview validation; do not promote production.**

The latest build and preview deployment are green. Remaining launch blockers are still:
1. Authenticated end-to-end checks on the actual preview origin (sign-up/confirmation, sign-in, profile persistence, save/unsave, application tracking, recovery and sign-out).
2. Verify saved and application rows persist in the same Supabase project; current project snapshot has zero rows for both.
3. Confirm Supabase Auth redirect allow-list includes the preview callback origin.
4. Run controlled deployed negative tests for Pages Functions private/reserved-address and redirect blocking.
5. Manually review and approve the first real opportunities; the public catalogue must stay empty until eligibility, requirements, deadline and official application link are verified.
6. Confirm Cloudflare production-branch ownership, custom-domain/DNS/TLS and rollback before any cutover.

Keep https://oportia.floot.app live as the production fallback. Do not run the manual Cloudflare production promotion workflow yet.
