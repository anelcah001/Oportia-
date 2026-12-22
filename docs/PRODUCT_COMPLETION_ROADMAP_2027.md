# Oportia whole-product completion roadmap — 22 December 2026

## Product outcome

Oportia is intended to be a dependable, mobile-first global platform where people can discover genuine scholarships, jobs, grants, fellowships, competitions and programmes; understand whether they may qualify; save opportunities; prepare applications; track progress; and follow useful opportunity intelligence.

The product promise remains **Discover. Verify. Apply.** Trust and accurate information take priority over listing volume.

## Current verified baseline

| Workstream | Current state | Exit condition |
|---|---|---|
| Independent web runtime | Cloudflare Pages preview is live; public routes render | Production candidate build and release checks pass |
| Public UI | Homepage, categories, newsroom, saved, applications and How It Works passed anonymous smoke test on 22 Dec | Repeat on mobile and after each production candidate |
| Catalogue | 470 records; 453 pending; 0 verified/published; 366 past-deadline | First small batch fully checked and published by an admin |
| Source coverage | 18 active sources; 3 feed/API URLs; 16 never checked | Each active source has a verified collection method and monitoring cadence |
| Discovery | Admin-only, source-registry based, draft-only import | Controlled import tests, duplicate/expiry checks, rate/timeout handling and audit logs |
| Verification | Four-check manual review and atomic review/audit RPCs exist | Admin end-to-end test proves evidence, checks, publication and rejection |
| Matching | Profile-based relevance scoring exists | Test with realistic profiles; explain uncertainty; never present score as eligibility decision |
| Saved opportunities | Member feature implemented | Two-account ownership/isolation and unavailable-listing tests pass |
| Application tracker | Status and private notes implemented | Two-account ownership/isolation and persistence tests pass |
| Application preparation | Default checklist plus optional admin-authored guides | Guide management and public guide visibility tested |
| Newsroom | Admin-capable model and public page exist; 2 drafts, 0 published | First sourced editorial item reviewed and published, with source and date |
| Reports | User reporting and admin review data model exists | Report submission and admin resolution tested |
| Notifications | Push table exists; browser push is deferred | Oportia-owned service worker, secure sender, opt-in/out and delivery tests |
| Database security | RLS enabled; least-privilege grants hardened on 22 Dec | Anonymous/member/admin acceptance matrix passes; Auth warning cleared |
| Hosting security | Cloudflare global fetch documents private/reserved IP blocking; app host/redirect checks remain | Deployed negative tests prove the Pages Functions reject private targets |
| Production migration | Guarded manual workflow exists; Floot remains authoritative | Auth redirects, mobile E2E, rollback, custom domain and deployment ownership verified |

## Execution phases

### Phase 1 — Trust and catalogue readiness (highest priority)
1. Inspect the existing UN Careers pending imports in small, reviewable batches.
2. Separate expired records from potentially current records without deleting history.
3. Check official application pages and capture accurate deadlines, eligibility, requirements, benefits and application URLs.
4. Confirm Grants.gov and WHO feed freshness through a controlled admin session.
5. Validate official feeds/APIs for the highest-value manual sources; never guess endpoint URLs.
6. Publish only records that pass all four human verification checks and have an HTTPS evidence URL.

**Done means:** the public board contains a small but genuinely useful set of current, sourced listings; every displayed record has clear eligibility, deadline, requirements and application route.

### Phase 2 — Member journey and matching
1. Test sign-up, email confirmation, sign-in, callback, sign-out, forgot-password and reset-password.
2. Test profile preferences and editing.
3. Test relevance matching against profiles with different nationalities, education levels, interests and opportunity types.
4. Test save/unsave and saved items that later become unavailable.
5. Test application tracking, private notes, status changes and removal.
6. Run two-member-account isolation tests for profiles, saved records and applications.

**Done means:** a member can create an account, receive relevant guidance, save a verified listing, prepare and track an application, and never see another member's private data.

### Phase 3 — Admin and editorial operations
1. Test source configuration, manual intake, duplicate detection, discovery and enrichment.
2. Confirm imported records remain pending drafts.
3. Test verification evidence, four checks, atomic approve/reject and audit history.
4. Test guides, newsroom, reports and admin access restrictions.
5. Add monitoring for failed imports, stale sources and admin publishing actions without logging bearer tokens or private user content.

**Done means:** administrators can operate the catalogue and editorial workflows safely, with a traceable review history and no accidental auto-publication.

### Phase 4 — Security, reliability and mobile polish
1. Enable leaked-password protection and re-run Supabase Security Advisor.
2. Complete deployed Cloudflare private-address negative tests.
3. Confirm RLS and table grants with anonymous, member and admin identities.
4. Test mobile layouts, keyboard access, loading/error/empty states and slow connections.
5. Decide whether browser push is in launch scope; if yes, implement an Oportia-owned worker and sender, otherwise clearly defer it.
6. Complete privacy, terms, contact/support, backup, incident and rollback checks.

**Done means:** the app is safe and understandable on common mobile devices, and operational failures can be detected and recovered from.

### Phase 5 — Controlled production cutover
1. Confirm Cloudflare Pages deployment ownership, production branch, environment variables and deployment history.
2. Confirm Supabase Auth redirect allow-lists for the independent host without removing the Floot callback.
3. Run the full acceptance matrix on the exact production candidate.
4. Verify custom-domain DNS and TLS, then perform a controlled cutover.
5. Keep Floot available as the rollback path until the new host has been stable and monitored.

**Done means:** the independent runtime is the verified public production service, with a tested rollback and no data loss.

## Non-negotiable operating rules

- Preserve the existing Supabase project and all user/catalogue data.
- Never put a service-role key in browser code, source control, logs or public documentation.
- Never invent opportunity details, deadlines, eligibility, benefits or feed endpoints.
- Never publish imported opportunities automatically.
- Never treat a match score as a qualification decision.
- Never claim account, RLS, deployment or security checks passed unless they were actually run and recorded.
- Keep Floot authoritative until every production cutover gate is complete.
