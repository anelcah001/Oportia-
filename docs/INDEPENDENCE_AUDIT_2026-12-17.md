# Oportia independence audit — 17 December 2026

## Scope
This is a source-level review of the current partial GitHub backup in `anelcah001/Oportia-`. It is not a production security certification or a successful independent build.

## Confirmed architecture
- React + TypeScript page components, React Query, CSS modules and Lucide icons.
- Supabase project URL: `https://cnmnhqeewmxyjcncmriu.supabase.co`.
- The frontend uses a Supabase publishable key. No service-role key or user credential was present in the reviewed files.
- Public discovery reads only records marked published and verified.
- Admin discovery and enrichment endpoints check the caller's Supabase session and then check that the user's profile role is `admin`.
- Discovery validates configured feed URLs as HTTPS and uses bounded response reads/timeouts in the reviewed provider paths.
- Enrichment only loads pending records and explicitly returns suggestions that an administrator must verify; it does not itself publish records.
- The admin interface records four manual checks (source, deadline, eligibility, requirements) and requires an evidence URL before publication (confirmed in the previously reviewed admin workflow).

## Important issues to resolve before independent deployment
1. **Backup is incomplete.** The current repository tree previously verified at 60 files, while the published Floot release reports 240 source files. The reviewed repository does not yet contain a complete application manifest/build configuration and all routes/assets. Do not attempt a clean deployment from this partial tree.
2. **Server-side URL safety needs hardening.** `safePublicHttpsUrl` rejects literal IPs and local-looking hostnames, but it does not itself resolve DNS and reject private, loopback, link-local or reserved IP answers. Before exposing server-side discovery/enrichment fetches outside Floot, use a deployment/runtime-compatible egress guard that validates DNS answers and re-validates every connection target, while preserving legitimate public sources.
3. **Runtime configuration should be separated.** The Supabase URL and publishable key are embedded in source. The key is intended for public clients, but independent deployment should move these values into public environment configuration and document the required variables. Never put a service-role key in client code.
4. **Authentication redirect configuration must be checked.** The current signup and password-recovery flows construct redirects from `window.location.origin`. The independent production domain must be added to Supabase Auth's allowed redirect URLs before switching traffic.
5. **Build and regression tests are not yet independently reproducible.** Package versions, lockfile, framework configuration, full source and test suite must be recovered before running a clean install, typecheck, tests and production build.

## Non-negotiable data safeguards
- Keep the existing Supabase project and data; do not create a replacement database or run destructive migrations.
- Imported opportunities remain pending/unverified. Never auto-publish.
- Only an administrator may publish after checking source, deadline, eligibility and requirements and recording public HTTPS evidence.
- Do not commit service-role keys, passwords, access tokens, private credentials or user data.

## Next execution order
1. Recover and verify the complete source inventory from the current Floot project.
2. Reconstruct the exact dependency manifest and build configuration from the project (do not guess versions).
3. Run clean build/typecheck/tests against the recovered source.
4. Harden server-side fetch egress and review admin authorization/RLS.
5. Configure an independent free-tier deployment and Supabase Auth redirects without switching the live domain prematurely.
6. Test mobile layouts, sign-up/sign-in, saved items, admin review, source discovery and publication safeguards.
7. Only then decide whether to switch the public URL and retire Floot.

## Current decision
The live Floot site remains the production site until an independent deployment passes the checks above. This audit records verified findings; it does not claim the migration is complete.
