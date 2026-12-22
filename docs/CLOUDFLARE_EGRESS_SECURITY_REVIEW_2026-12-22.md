# Cloudflare outbound-fetch security review — 22 December 2026

## Decision summary

Oportia's independent runtime currently deploys its discovery and enrichment handlers as Cloudflare Pages Functions. Those handlers use the platform global `fetch()` API for both Supabase requests and configured official-source requests.

Cloudflare's current Workers Fetch documentation (updated 16 December 2026) states that deployed global `fetch()` enforces outbound IP protections:
- Direct private, loopback and link-local IP literals are blocked.
- Hostnames resolving to reserved/private ranges, including RFC1918, loopback, link-local and IPv6 unique-local ranges, are blocked.
- Hostnames resolving to internal Cloudflare IPs are blocked.
- These protections apply independently of the `global_fetch_strictly_public` compatibility flag.

This is meaningful platform-level protection for the Cloudflare Pages Functions deployment. It addresses the key private-address resolution concern for that hosting path without introducing a custom DNS resolver or an unreviewed proxy. It is not a blanket guarantee against every SSRF class, and it does not apply to a separate Vercel/Node deployment.

Reference: https://developers.cloudflare.com/workers/runtime-apis/fetch/

## Existing application-level controls

The independent runtime also:
- accepts only HTTPS URLs on named public hosts and rejects credentials, non-standard ports, local names and IP literals;
- restricts discovery to the configured source homepage or a small, explicit official API-host allowlist;
- restricts enrichment to the linked source's own hostname;
- disables automatic redirects and rejects 3xx responses;
- limits request bodies, upstream response sizes and request duration;
- requires a valid Supabase bearer session and administrator role before discovery/enrichment;
- inserts imported records as pending, unpublished drafts only.

These controls are complementary to Cloudflare's edge protections. They must remain in place.

## Hosting-specific release rule

1. Treat Cloudflare Pages Functions as the supported deployment path for discovery/enrichment until another host has its own independently tested egress controls.
2. Do not describe the Vercel adapter as SSRF-hardened merely because the Cloudflare deployment has platform IP protections. If Vercel is enabled, add and test a host-specific egress layer that blocks private/reserved destinations at connection time.
3. Do not enable arbitrary user-supplied URLs. Keep source URLs administrator-configured and constrained to the source registry.
4. Continue rejecting redirects. If redirects are ever required, validate every destination and do not rely on the initial URL's hostname check.
5. Confirm the deployed Pages Functions are actually handling the live discovery/enrichment routes; a static Pages deployment or successful frontend build alone is not proof.
6. Add deployed negative tests using controlled hostnames that resolve to loopback/private/link-local addresses, plus a redirect-to-private-address case. Confirm the request is blocked before any internal service can be reached. Do not use real internal infrastructure as a test target.

## Updated risk classification

- Cloudflare Pages Functions: platform-level private/reserved IP blocking is documented by Cloudflare and complements Oportia's URL/host/redirect restrictions. Mark this control as **platform-protected, pending Oportia deployment-specific negative tests**.
- Vercel/Node adapter: no equivalent egress protection has been demonstrated in this repository. Mark as **not approved for untrusted outbound fetches** until a separate control is implemented and tested.
- Application authorization, RLS, account flows and manual publishing: unaffected by this review and remain separate release gates.

## What this review does not certify

This is a source/documentation review, not a penetration test. It does not prove:
- every deployed request reaches a Cloudflare Pages Function rather than another adapter;
- every private/reserved DNS answer is blocked in Oportia's exact deployed configuration;
- Supabase RLS policies isolate anonymous, member and admin data correctly;
- authenticated sign-in, recovery, saved items, application tracking or admin review works end to end;
- the catalogue contains publishable opportunities.

Keep Floot as the production fallback and do not perform a custom-domain cutover based on this review alone.
