# Secure egress hardening — 20 December 2026

## Implemented on the isolated branch

- Added `helpers/safeServerFetch.ts`, a Node-only outbound HTTPS transport.
- Resolves all A/AAAA answers before connecting and rejects the entire hostname if any answer is private, reserved, loopback, link-local, multicast, or a cloud metadata address.
- Pins the TLS socket to the validated address while retaining the original hostname for TLS SNI and certificate verification.
- Rejects non-HTTPS, credentials, IP literals, local hostnames and non-standard ports.
- Revalidates each redirect and caps redirect count, request bytes, response bytes and request time.
- Added IPv4/IPv6 regression tests for public, private, loopback, link-local, reserved, translation and metadata ranges.
- Wired both Vercel/Node API adapters and the new standalone Node server to use the DNS-pinned transport.
- Added a Node container and Render preview blueprint. The Node API requires a shared secret at its gateway before it will serve authenticated API requests.
- Changed Cloudflare Pages API functions to proxy only to a fixed HTTPS Node API origin. They fail closed with HTTP 503 if the origin or shared secret is not configured, reject redirects, and enforce a request-body limit.
- Added CI container build and runtime smoke checks, including missing/incorrect gateway-secret rejection.

## Platform architecture

Cloudflare Pages' Workers fetch runtime cannot pin a validated DNS answer to the TLS socket. Therefore it must not fetch opportunity-source URLs itself. The Pages functions now act only as a gateway to the fixed Node API origin. The Node API performs all outbound source and Supabase fetches through the DNS-pinned transport.

The Pages preview will show a controlled 503 for discovery/enrichment until both the Node API service and matching Cloudflare Pages environment variables are configured. This is intentional fail-closed behavior, not a completed live deployment.

## Verification

- Latest successful GitHub Actions build: run #232; matching pull-request validation: run #233, including dependency install, frontend type-check, 61 runtime tests, serverless adapter type-check, production build, Pages fallback validation, Docker image build and container smoke test.
- The container smoke test checks `/healthz`, the sign-in route, and rejection of API requests with a missing or incorrect gateway secret.
- This validates build and local container behavior. It does not yet validate a deployed Render service, Cloudflare-to-Node connectivity, DNS behavior against live malicious DNS fixtures, or full Supabase auth/admin flows.

## Remaining deployment gates

1. Create the Render preview service from `render.yaml` and set a strong `O_PORTIA_NODE_API_SECRET`.
2. Add the Render service's exact HTTPS origin and the same secret to Cloudflare Pages preview environment variables as `O_PORTIA_NODE_API_ORIGIN` and `O_PORTIA_NODE_API_SECRET`.
3. Redeploy the Pages preview and confirm discovery/enrichment route through the Node API, including a missing-secret and wrong-secret rejection.
4. Test successful requests to trusted official feeds and a controlled DNS fixture that returns a mixed public/private answer; all non-public answers must be rejected before connection.
5. Run anonymous, ordinary-member and administrator acceptance tests.
6. Only then consider merging and production rollout.

## Safety

- This work remains on the isolated `secure-egress-hardening` branch and draft PR #2; it has not been merged or deployed to production.
- No production traffic or Supabase data was changed.
- Do not re-enable direct Cloudflare Pages outbound discovery/enrichment.
- Do not place the shared secret in Git, frontend bundles, source files, logs or client-visible responses.
