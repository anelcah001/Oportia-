# Oportia quality and release gates — 18 December 2026

## Work completed in this review

- Personalised matching now compares preferred countries as complete country values, not arbitrary substrings. It accepts comma/semicolon/pipe/slash-separated location components and normalises documented aliases.
- Saved opportunities now distinguish currently public-and-verified listings from listings whose publication state has changed. The saved record remains visible so the member can remove it or inspect the unavailable notice; the UI no longer falsely labels every saved record as verified.
- Date-only display formatting rejects impossible calendar dates rather than allowing JavaScript to roll them into another month.
- Date-only deadline evaluation rejects impossible calendar dates rather than eventually treating malformed data as a real expired deadline.
- Added regression coverage for country preference false positives, aliases, global matching, publication gates, invalid dates and deadline handling.
- Added matching rules documentation.

## Confirmed product contracts

1. Public discovery requests filter on `publication_status=published`, `verification_status=verified`, and `status=published`.
2. Public detail lookup applies the same three status conditions.
3. Admin review queue reads pending records in bounded pages of 500, with a client-side maximum of 5,000 per load.
4. Imported opportunities remain pending until a human administrator reviews them.
5. Matching scores are relevance hints, not eligibility probabilities or acceptance guarantees.
6. Saved opportunities may outlive their public listing; the UI now communicates that state instead of claiming a stale listing is verified.

## Risks and known product limitations

- Homepage discovery now loads verified opportunities in 60-record pages with an explicit Load more control. The Supabase helper clamps page sizes and offsets and falls back to safe defaults for non-finite numeric inputs. Search and category changes reset the result set, and the query uses stable ordering plus PostgREST offsets. Load more remains available when client-side filters hide every currently loaded row, and the interface discloses that client-side type, country, availability and personalised-match filters operate on records loaded so far.
- Admin review is implemented as separate REST operations. Approval writes a verification log and then conditionally updates the pending opportunity. If the update fails due to a concurrent review or policy failure, the log can exist without the listing being published. A transactional database RPC or equivalent server-side transaction is the recommended future fix, after schema and RLS are recovered and reviewed.
- Administrator detail edits now check the returned representation from the conditional `verification_status=pending` update. If another reviewer has already changed the record, the UI receives an explicit stale-record error instead of displaying a false save-success message. This is optimistic concurrency protection for edits, not a replacement for atomic approval/rejection transactions.
- The URL helper checks URL syntax and literal hostnames but cannot defend by itself against public-looking DNS names resolving to private addresses. Deployment egress protection remains a release blocker.
- Live Supabase RLS policies have not been independently inspected or tested.
- The repository still lacks the original package manifest, lockfile, runtime/build configuration and CI setup. No independent build or test execution is claimed.

## Acceptance tests before release

### Member experience
- Anonymous users can browse only verified and published opportunities.
- Members can save, remove, and track only their own records.
- Saved records whose publication state changes are clearly marked as unavailable.
- Application notes and status updates remain private to the owning member.
- Invalid dates never display as valid dates or get silently treated as expired real deadlines.

### Matching and discovery
- Discovery fetches 60 verified records initially and exposes an explicit Load more control while another page may exist.
- Search/category changes reset pagination; loading failures on later pages are surfaced without discarding already loaded results.
- Country aliases and exact country boundaries are tested.
- Missing eligibility data is treated as unknown, not as a confirmed exclusion.
- Global eligibility does not create a false nationality exclusion.
- Relevance scores never override explicit eligibility restrictions.
- Discovery pagination is implemented and tested against datasets larger than the current 60-record response cap.

### Administration and trust
- Only administrators can read or mutate review queues, sources, reports, guides and newsroom drafts.
- Opportunity publishing requires evidence and all manual checks.
- Newsroom publishing requires a named source organisation and a syntactically valid public HTTPS source URL; optional image URLs must also pass the public-HTTPS URL validator.
- Approval/rejection writes and status transitions are atomic.
- Feed and official-page fetches cannot reach private, loopback, link-local, metadata or internal network targets.
- All status gates and audit trails are verified against live RLS policies.

### Build and deployment
- Recover exact framework/runtime, dependency versions, lockfile and build configuration.
- Clean install, typecheck, all tests and production build pass in an independent environment.
- Preview deployment is tested on mobile before any production traffic change.
- Existing Floot production and the existing Supabase project remain authoritative until the replacement passes every release gate.
