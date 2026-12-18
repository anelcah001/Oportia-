# Discovery pagination test plan

## Implemented behavior

- The public opportunity query applies all three publication gates: published publication state, verified verification state, and published status.
- The first page requests 60 records.
- The client requests subsequent pages using the number of already loaded records as the PostgREST offset.
- Each page is bounded to 60 records (the query helper caps page size at 100).
- Ordering is deterministic: application deadline ascending with null deadlines last, then creation time descending, then unique opportunity ID ascending.
- Search and category changes clear the current list and restart at offset zero.
- A later-page failure leaves already loaded records visible and shows a retryable error state; the Load more control remains available.
- The control is hidden when the last returned page contains fewer than 60 records.

## Manual verification matrix

| Scenario | Expected result |
| --- | --- |
| 0 verified records | Empty state; no Load more control |
| 1–59 verified records | All records shown; no Load more control |
| Exactly 60 verified records | First page shown; Load more fetches the next page and then hides when empty |
| 61–120 verified records | First 60 shown; next page adds remaining records |
| More than 120 verified records | Each activation appends the next 60 without replacing prior rows |
| Change search while page 2 is loading | Old response is ignored; new search starts from page 1 |
| Change category after loading multiple pages | Old list is cleared and category starts from page 1 |
| Later-page network error | Previously loaded rows remain visible and an error is shown |
| Same deadline and creation timestamp | Unique ID tie-breaker gives stable ordering |
| Unverified or unpublished records exist | They never appear in public discovery pages |

## Release limitations

- The homepage's type, country, availability and matching filters run on the pages currently loaded in the browser. They are not yet server-side filters over the complete result set.
- Offset pagination can become less efficient on very large tables. A future cursor/keyset implementation should be evaluated after the exact schema and indexes are confirmed.
- This repository currently has no recovered package manifest, lockfile or test runner configuration, so this plan is not a claim that automated tests have run.
