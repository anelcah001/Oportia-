# Live catalogue and source audit — 22 December 2026

## Scope

Read-only aggregate queries against the existing Oportia Supabase project on 22 December 2026. No opportunity rows, source records, or newsroom records were changed by this audit.

## Current catalogue snapshot

| Measure | Live result |
|---|---:|
| Opportunity records | 470 |
| Pending verification | 453 |
| Verified and publicly published | 0 |
| Past application deadlines | 366 |
| Missing eligibility text | 470 |
| Missing application requirements | 470 |
| Missing application URL | 17 |
| Configured source records | 19 |
| Active sources | 18 |
| Active sources with feed URLs | 3 |
| Active sources without feed URLs | 15 |
| Active sources never checked | 16 |
| Newsroom records | 2 |
| Published newsroom records | 0 |
| Draft newsroom records | 2 |
| Categories | 24 |

The totals differ from the 19–20 December snapshot because new records have since been added. Always use a fresh database audit before making launch decisions.

## Opportunity records by source

| Source | Records | Pending | Past deadlines |
|---|---:|---:|---:|
| United Nations Careers — Job Feed | 451 | 451 | 366 |
| TEST — NASA RSS (inactive) | 16 | 0 | 0 |
| World Health Organization Careers | 2 | 2 | 0 |
| All other configured sources combined | 0 | 0 | 0 |

The 451 UN Careers records remain pending. The 366 past-deadline records must not be bulk-published. They should be reviewed and classified through a deliberate archive/expiry process, preserving audit history. Missing eligibility and requirements must be researched from official notices; never fabricate those fields.

## Source coverage

Three active sources currently have feed/API URLs configured:
- Grants.gov — Public Opportunities API
- United Nations Careers — Job Feed
- World Health Organization Careers

Only two active sources have a recorded `last_checked_at` timestamp. Sixteen active sources have never been checked. The configured feed URLs are not proof of a successful current import; check freshness and response quality in a controlled admin session.

The other 15 active sources remain manual. Validate each official API/RSS endpoint and its terms before adding it. ReliefWeb requires an approved API appname; FAO's RSS endpoint must be generated from its official UI; WHO's portal feed URL is already configured and should be checked for freshness.

## Publication rule

No public listing is currently ready to display. Continue to require a human administrator to verify the official source, current deadline (or explicitly no deadline), eligibility, requirements and official application route, and to record an HTTPS evidence URL. Discovery and enrichment must remain draft-only.

## Next operational work

1. Review a small sample of the 451 UN Careers imports and measure which records are current, complete and link to official detail pages.
2. Identify expired records for a reviewed archive/expiry workflow; do not silently delete or mass-edit them.
3. Run a controlled draft-only check of Grants.gov and WHO using an authenticated admin session.
4. Validate official endpoints for high-value manual sources, starting with FAO, ReliefWeb, WHO portal freshness, UNHCR, UNICEF, AU and Erasmus Mundus.
5. Publish the first small batch only after the complete verification checklist is satisfied.

## Evidence boundary

This audit contains aggregate counts and source-level counts only. It does not claim that authenticated discovery, member account workflows, admin review or publication were tested.
