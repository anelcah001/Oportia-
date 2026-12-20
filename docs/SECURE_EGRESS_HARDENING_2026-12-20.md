# Secure egress hardening — 20 December 2026

## Change set

- Added `helpers/safeServerFetch.ts`, a Node-only outbound HTTPS transport.
- Resolves all A/AAAA answers before connecting and rejects the entire hostname if any answer is private, reserved, loopback, link-local, multicast, or a cloud metadata address.
- Pins the TLS socket to the validated address while retaining the original hostname for TLS SNI and certificate verification.
- Rejects non-HTTPS, credentials, IP literals, local hostnames and non-standard ports.
- Revalidates each redirect and caps redirect count, request bytes, response bytes and request time.
- Added regression tests for public and blocked IPv4/IPv6 ranges and mixed DNS answers.
- Wired the Vercel/Node API adapters to use the DNS-pinned transport.

## Important platform boundary

Cloudflare Pages Functions use the Workers fetch runtime. That runtime does not expose a supported way for this application to pin a DNS answer to the TLS connection. Therefore the Cloudflare Pages `/_api/discover` and `/_api/enrich` handlers now fail closed with HTTP 503 rather than making unpinned outbound requests.

The public frontend remains available on the Pages preview, but discovery and page enrichment are temporarily unavailable there. They must be served through the Node API adapters (or another independently verified DNS-pinning egress service) before those features are re-enabled on a host.

## Not yet complete

- This change is on the isolated `secure-egress-hardening` branch and has not been merged or deployed to production.
- The Node API adapters have not yet been deployed to a live host or tested end-to-end against Supabase.
- No production traffic or Supabase data was changed.
- Do not treat this as a completed production security fix until CI passes, the Node API host is deployed, and a controlled test confirms DNS pinning and all admin/auth workflows.

## Release gates

1. Pass CI and the DNS/IP regression suite.
2. Deploy the Node API runtime with environment and secret handling reviewed.
3. Route discovery and enrichment through that Node runtime only.
4. Verify successful fetches for approved official sources and rejection of mixed/public-private DNS answers.
5. Run anonymous, member and admin acceptance tests.
6. Re-enable the Pages API proxy only after it targets the secured Node service and authenticates requests.
