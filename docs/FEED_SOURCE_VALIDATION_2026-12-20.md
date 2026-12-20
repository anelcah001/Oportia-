# Official feed and API validation — 20 December 2026

## Purpose

Increase Oportia's discovery coverage without guessing feed URLs, scraping pages against source terms, or exposing arbitrary server-side fetches. A source's careers homepage is not automatically its feed endpoint. Validate the exact URL and response before changing the live source registry.

## Live source registry snapshot

A read-only query of `public.oportia_sources` confirms 19 records, 18 active, and only two active sources with feed URLs configured:

| Source | Configured method | Feed/API URL | Next action |
|---|---|---|---|
| Grants.gov — Public Opportunities API | API | `https://api.grants.gov/v1/api/search2` | Keep configured; run a small draft-only admin test after egress guard is resolved. |
| United Nations Careers — Job Feed | RSS | `https://careers.un.org/jobfeed` | Keep configured; inspect imported records and test current feed freshness. |
| ReliefWeb Jobs & Training | Manual | none | Obtain an approved ReliefWeb API appname; then configure the documented official API endpoint. |
| WHO Careers | Manual | none | Official WHO page confirms RSS links exist on external-candidate and internship portals, but exact feed URL must be captured from those portals before configuration. |
| FAO Careers | Manual | none | Official FAO job-search page exposes a “Create an RSS feed” control; generate a source-specific feed and validate the final URL before configuration. |
| Other active sources | Manual | none | Keep manual until each source exposes a documented official API/feed or an approved collection method. |

## Verified official-source evidence

### United Nations Careers

- Official feed endpoint: https://careers.un.org/jobfeed
- The endpoint is identified by the official UN Careers page as the job openings RSS feed.
- Source homepage and feed hostname match, which is compatible with Oportia's current same-host feed allowlist.
- Evidence: https://careers.un.org/jobfeed

### Grants.gov

- Existing source registry points to the official Grants.gov API homepage and the API search endpoint: https://api.grants.gov/v1/api/search2
- Oportia's discovery adapter contains a dedicated Grants.gov request/response parser and an explicit approved-host exception for `api.grants.gov`.
- Keep all imported results as pending drafts; never auto-publish API results.

### ReliefWeb

- The official ReliefWeb API is the appropriate structured source for humanitarian jobs and training.
- Oportia's adapter supports `https://api.reliefweb.int/v2/jobs`, but requires an approved appname in the configured request URL.
- Do not configure a placeholder appname or run discovery until approval is obtained.
- Official API documentation: https://apidoc.reliefweb.int/

### WHO Careers

- WHO's official application guidance states that RSS URLs are provided from the external-candidate and internship career portals.
- The main careers site is not itself the feed URL. Capture and test the exact feed link from each portal before storing it.
- Official evidence: https://www.who.int/careers/apply-for-a-position
- External candidate portal: https://careers.who.int/careersection/ex/jobsearch.ftl
- Internship programme: https://www.who.int/careers/internship-programme

### FAO Careers

- FAO's official external careers job-search page exposes a “Create an RSS feed” control.
- The generated RSS URL may be tied to search criteria; do not invent a static feed URL. Generate a broad, unfiltered feed in the official UI and validate the resulting endpoint.
- Official evidence: https://jobs.fao.org/careersection/fao_external/jobsearch.ftl

## Implementation guardrails

1. Keep the current 2 active feed configurations unchanged until a replacement URL has been verified.
2. Capture the exact URL from the source's official portal, then test HTTPS, response status, content type, and RSS/Atom/API shape.
3. Check that the endpoint hostname is allowed by Oportia's source-host policy. Do not broaden the allowlist simply to make a feed work.
4. Confirm the source's terms and any registration/appname requirements.
5. Run a small import batch; inspect titles, canonical links, organizations and deadlines.
6. Confirm duplicates and expired entries are counted correctly.
7. Confirm every imported record remains `verification_status=pending`, `status=draft`, and `publication_status=draft`.
8. Only an administrator may later verify and publish after checking the official listing, deadline, eligibility, requirements and application route.

## Important security dependency

The current hostname allowlist and manual-redirect rejection do not solve DNS rebinding or private-address DNS answers. Do not treat a successful feed URL test as proof that server-side fetching is safe. Resolve the P0 egress-control blocker in `docs/LAUNCH_READINESS_AUDIT_2026-12-20.md` before enabling broader discovery.
