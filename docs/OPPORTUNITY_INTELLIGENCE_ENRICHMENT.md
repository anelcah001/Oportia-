# Evidence-backed opportunity enrichment

## Purpose
The administrator's official-page analysis now extracts clearly labelled opportunity facts from the linked source page. It is a review aid, not an automatic verification or publication system.

## Extracted fields
- Opportunity description / overview
- Application deadline (only when an explicit labelled date is detected)
- Eligibility and applicant criteria
- Benefits, funding, salary or stipend
- Application steps and required documents

## Evidence and uncertainty
Each extracted section retains its heading and text excerpt in the administrator's review notes. Extracted facts carry conservative medium confidence and remain suggestions. Missing fields stay null. In particular, failure to detect a deadline does not mean the opportunity has no deadline.

The parser strips scripts, styles, navigation, forms, footer/header content and other non-content HTML before looking for labelled sections. It does not infer nationality, age, education, funding or other criteria from an opportunity title.

## Security boundaries
- The endpoint requires a valid Supabase bearer session and administrator role.
- Only records still pending verification may be analysed.
- The record must be linked to a registered official source.
- The detail page hostname must match the official source hostname.
- Redirects are rejected; non-HTML pages, oversized responses and timed-out requests fail closed.
- The secure Node runtime replaces global fetch with the DNS-validated, address-pinned outbound transport before the handler runs.

## Publishing boundary
No extracted value is written to the opportunity row automatically. An administrator must review the source and values, copy only accurate details into the editor, save the record while it remains pending, and complete the separate verification checklist before publishing. Explicitly detected deadlines can be copied into the date editor; the administrator must confirm the date before saving or publishing. The editor preserves an existing deadline unless the administrator changes it. Ambiguous numeric date formats are shown as suggestions but are not automatically converted into a date, to avoid swapping day and month.

## Test coverage
The regression suite covers labelled sections, unknown/missing facts, page-noise removal, entity decoding and retained source excerpts. Full acceptance still requires a passing CI run and authenticated preview tests against representative UN and WHO notices.
