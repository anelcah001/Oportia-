# Oportia quality and release gates — 19 December 2026

## Work completed in this review

- Personalised matching compares preferred countries as complete country values, not arbitrary substrings. It accepts comma/semicolon/pipe/slash-separated location components and normalises documented aliases.
- Saved opportunities distinguish currently public-and-verified listings from listings whose publication state has changed. Saved records remain visible so members can remove them or inspect an unavailable notice.
- Date-only display formatting and deadline evaluation reject impossible calendar dates.
- Regression coverage includes country preference false positives, aliases, global matching, publication gates, invalid dates and deadline handling.
- Homepage discovery loads verified opportunities in 60-record pages with an explicit Load more control. Search/category changes reset the result set; stable ordering and bounded pagination are used.
- Admin review queue reads pending records in bounded pages. Administrator edits use conditional pending-state updates to avoid reporting false save success after concurrent review.
- Independent runtime has a reproducible npm lockfile, Vite/React build, frontend type-check, runtime adapter tests, serverless type-check, Pages fallback and artifact upload.
- Serverless API adapters reject non-POST methods, enforce a 1 MiB incoming body ceiling, and add private no-store/security response headers. Endpoint-level streamed body checks also protect direct handler use.
- Feed discovery skips entries with a deadline calendar day before the current UTC day; no-deadline and current-day entries remain available for human review. Expired items are counted separately from duplicates and malformed entries. Existing database records are not retroactively changed.\n- Feed discovery is restricted to the linked official source hostname or explicitly approved API hosts. Enrichment is restricted to the linked official source hostname and does not follow redirects.
- Latest independent CI run #118 (commit a3df993d9d738a8ea8d2cca51a526a3795e9124d) completed successfully: 29 runtime tests passed, zero failed; frontend and serverless type-checks and production build also passed. Cloudflare Pages main deployments #9, #10 and #11 succeeded at https://oportia-1zg.pages.dev. Browser checks passed for the homepage, sign-in, sign-up, password reset and signed-out admin gate; no forms or production data were changed.

## Confirmed product contracts

1. Public discovery and detail lookup filter on publication_status=published, verification_status=verified, and status=published.
2. Admin review queue reads pending records in bounded pages; the client limits each load.
3. Imported opportunities remain pending until a human administrator reviews them.
4. Matching scores are relevance hints, not eligibility probabilities or acceptance guarantees.
5. Saved opportunities may outlive their public listing; the UI communicates that state instead of claiming a stale listing is verified.
6. The independent runtime reuses the existing Supabase project. The existing Floot production site remains authoritative until the replacement passes release gates.

## Current source-catalogue snapshot (19 December 2026)\n\nA read-only audit found 19 source records (18 active), 468 opportunity records, 451 pending UN Careers imports, and zero verified-and-published opportunities. Only two active sources have feed URLs configured. Source coverage work must validate official feed/API access and keep all new imports private until a human checks the original listing, deadline, eligibility and application route.\n\n## Risks and known product limitations

- Client-side type, country, availability and personalised-match filters operate on records loaded so far; the interface discloses this.
- Admin approval/rejection currently uses separate REST operations. A verification log can exist without a successful listing update if a concurrent review or policy failure occurs. A transactional database RPC is a future improvement after schema and RLS are reviewed.
- URL syntax and hostname allowlists reduce arbitrary-host SSRF exposure, but do not pin DNS results or prevent a public-looking hostname from resolving to a private address. Deployment-level egress controls or DNS/IP validation with connection pinning remain a release blocker.
- A read-only review of the existing Supabase project found RLS enabled on all 11 application tables and reviewed broad policy boundaries. This is not a substitute for end-to-end role and ownership tests against the deployed application.
- Supabase security advisor reported leaked-password protection disabled. This setting has not been changed.
- The independent runtime is deployed to Cloudflare Pages at https://oportia-1zg.pages.dev. The Floot domain remains the established production URL; custom-domain cutover and full end-to-end acceptance are still pending.
- Supabase Auth redirect allow-list must be updated only after the preview/production host URL is known. Browser push needs an Oportia-owned service worker and sender.

## Acceptance tests before release

### Member experience
- Anonymous users can browse only verified and published opportunities.
- Members can save, remove, and track only their own records.
- Saved records whose publication state changes are clearly marked as unavailable.
- Application notes and status updates remain private to the owning member.
- Invalid dates never display as valid dates or get silently treated as real deadlines.

### Matching and discovery
- Discovery fetches 60 verified records initially and exposes Load more while another page may exist.\n- Feed imports skip past-deadline entries and report the expired count without publishing any records.
- Search/category changes reset pagination; later-page failures do not discard already loaded results.
- Country aliases and exact country boundaries are tested.
- Missing eligibility data is treated as unknown, not as a confirmed exclusion.
- Global eligibility does not create a false nationality exclusion.
- Relevance scores never override explicit eligibility restrictions.
- Pagination is tested against datasets larger than the initial response cap.

### Administration and trust
- Only administrators can read or mutate review queues, sources, reports, guides and newsroom drafts.
- Opportunity publishing requires evidence and all manual checks.
- Newsroom publishing requires a named source organisation and a syntactically valid public HTTPS source URL; optional image URLs must also pass validation.
- Approval/rejection writes and status transitions are made atomic before production release.
- Feed and official-page fetches cannot reach private, loopback, link-local, metadata or internal network targets, including through DNS rebinding.
- Role, ownership, status gates and audit trails are verified against live RLS policies.

### Build and deployment
- Clean install, frontend type-check, runtime tests, serverless type-check and production build pass in an independent environment.
- Cloudflare preview is deployed and verified with matching Pages Functions and static assets.
- Sign-in, callback/password reset, saved opportunities, application tracking, admin review, source discovery, enrichment and publishing protections pass on mobile against the existing Supabase project.
- Browser push is rebuilt with an Oportia-owned service worker and sender or explicitly excluded from launch scope.
- Existing Floot production and the existing Supabase project remain authoritative until every release gate passes.
