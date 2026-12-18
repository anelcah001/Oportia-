# Oportia source-level security review — 18 December 2026

## Scope
Read-only review of the recovered GitHub source, focused on the public Supabase client, admin discovery endpoint, enrichment endpoint and URL validation. This is not a penetration test and does not inspect live Supabase policies or production runtime configuration.

## Confirmed safeguards
- The browser client uses the Supabase publishable key, not a service-role key. A publishable key is intended to be public; database access must therefore be protected by Row Level Security.
- Admin discovery and enrichment require a bearer token, validate it through Supabase Auth, then query the caller's `profiles.role` and require `admin`.
- Enrichment only loads records whose `verification_status` is `pending`.
- Discovery inserts imported listings as drafts/pending (the application workflow must continue to require human review).
- Outbound requests disable automatic redirects and impose response-size limits and timeouts in the reviewed handlers.

## Findings requiring action before independent deployment

### High priority — DNS rebinding / private-address resolution
`helpers/safeUrl.tsx` rejects IP literals, local hostnames and several reserved suffixes, but validates only the hostname string. It does not resolve DNS and reject answers in loopback, private, link-local, multicast or other special-use ranges. A public-looking hostname can resolve to an internal address or change its answer between validation and connection. The server-side fetches in `endpoints/discover_POST.ts` and `endpoints/enrich_POST.ts` therefore need a deployment-level egress control or a fetch implementation that resolves, validates and pins the connection target while preserving TLS hostname verification. Revalidate every redirect target if redirects are ever enabled. Until that control exists, keep these endpoints restricted to trusted administrators and trusted source configurations; do not expose arbitrary user-submitted URLs.

### High priority — verify database authorization independently
The frontend embeds a publishable key and directly calls Supabase REST for profiles, saved opportunities, applications, guides and admin data. This is normal for Supabase only when RLS and grants are correct. The recovered client source cannot prove those policies. Before release, verify that users can read/update only their own profile and records; only admins can mutate source configuration, opportunities, guides and newsroom content; public reads expose only published AND verified opportunities; and anonymous users cannot access private profile/application data. Test with anonymous, ordinary-user and admin accounts.

### Medium priority — session handling
The custom client stores the access and refresh tokens in `localStorage`. This is accessible to same-origin JavaScript, so any XSS can expose the session. Review all rendered user content for safe escaping, avoid injecting untrusted HTML, apply a restrictive Content Security Policy at the host, and consider a server-managed secure, HttpOnly cookie session if the recovered runtime supports it. Do not change auth architecture until the original callback and session flows are fully tested.

### Medium priority — configuration and secrets
The Supabase publishable key and project URL are public client configuration, not secrets. Keep them out of privileged trust assumptions. No service-role key should be placed in client code or committed to Git. Any future server-only secret must be stored in deployment secret storage and rotated if ever exposed.

### Medium priority — response and failure behavior
The discovery endpoint can fetch configured feeds and APIs; enrichment fetches official opportunity pages. Keep response-size limits, timeouts, strict content-type checks, and manual redirect rejection. Add structured audit logs for admin actions without logging bearer tokens, full response bodies, or sensitive profile data. Ensure errors returned to the browser do not expose upstream secrets or internal network details.

## Required security acceptance tests
1. URL validation rejects IPv4/IPv6 literals, localhost aliases, private and link-local DNS answers, IPv4-mapped IPv6, unusual numeric IP encodings, and DNS answers that change between validation and connection. The URL helper spec now includes regression cases for alternate numeric IPv4 spellings; these tests have not yet been executed in an independent build.
2. Server fetches cannot reach loopback, RFC1918, IPv6 ULA/link-local, cloud metadata endpoints, or internal service networks.
3. Redirects are rejected or each hop is independently validated and pinned.
4. Anonymous and ordinary users receive 401/403 from discovery/enrichment; an admin with an expired or revoked token is rejected.
5. RLS tests prove cross-user profile, saved-item and application reads/writes are denied.
6. Public discovery returns only records satisfying the published and verified conditions.
7. Imported records remain pending/unverified until an administrator completes manual source, deadline, eligibility and requirement checks.

## Deployment decision
**Do not switch production or deploy the recovered endpoints publicly yet.** First recover the exact original runtime and lockfile, then implement the deployment-specific egress guard and verify live RLS policies. Existing Floot production and the current Supabase project remain untouched.
