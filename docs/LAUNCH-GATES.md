# Oportia launch gate checklist

## Current independent deployment

- Preview: https://independent-runtime.oportia-1zg.pages.dev/
- Branch: `independent-runtime`
- Supabase project: `cnmnhqeewmxyjcncmriu`
- Production remains on Floot until the gates below are complete.
- Never promote the Cloudflare preview to production solely because a build passes.

## Authentication gate

1. In Google Cloud Console, create or select a project.
2. Configure the OAuth consent screen with the app name `Oportia` and the appropriate support/contact details.
3. Create an OAuth Client ID of type **Web application**.
4. Add the exact authorized redirect URI:
   `https://cnmnhqeewmxyjcncmriu.supabase.co/auth/v1/callback`
5. In Supabase Dashboard → Authentication → Providers → Google, enable Google and enter the client ID and client secret.
6. In Supabase Dashboard → Authentication → URL Configuration, retain these allowed callback URLs:
   - `https://oportia-1zg.pages.dev/auth/callback`
   - `https://independent-runtime.oportia-1zg.pages.dev/auth/callback`
   - `https://oportia.floot.app/auth/callback`
   - `http://localhost:3000/auth/callback`
7. Save provider settings. Test sign-in from the independent preview on a real browser, complete the Google consent flow, and verify that the account session returns to Oportia.
8. Never commit or share the OAuth client secret. Enter it only in the Supabase provider settings.
9. Treat any client secret previously exposed in a screenshot as compromised and rotate it before enabling the provider.

Email confirmation currently uses Supabase's built-in email sender, which has a strict low-volume limit. Do not turn off email confirmation to work around that limit. Google OAuth is the preferred low-cost sign-in path once the provider credentials are configured.

## Latest database and source audit (2026-12-24)

Read-only audit of `public.opportunities` and `public.oportia_sources`:

- 470 opportunity records total: 453 pending drafts and 17 archived/rejected.
- All 453 pending drafts are missing both eligibility and application requirements; none are ready for automatic publication.
- 367 pending drafts have a past deadline. Two pending drafts have no deadline. The remaining pending drafts must still be checked against their official detail pages.
- 18 active sources are configured: 7 have a feed/listing URL and 11 currently require manual discovery or a verified integration.
- The configured feed/listing sources include Grants.gov, IOM, UNESCO, UNICEF, United Nations Careers, WFP and WHO.
- The IOM, UNESCO, UNICEF and WFP specialist listing extractors are restricted to their approved official hosts and create drafts only.
- UNDP Careers now uses the public Oracle Candidate Experience listing and detail endpoints on the verified `estm.fa.em2.oraclecloud.com` host; the importer enriches up to 25 new records per run with the official vacancy detail, closing date, eligibility text and requirements, then creates drafts only.
- Imported records are not published automatically. No bulk publication or bulk archival should be performed from this audit alone.

## Data-quality and publishing gate

- Every record must have a valid official source, current application URL, deadline or explicit no-deadline confirmation, organization, location/country where stated, eligibility, requirements and a useful description.
- Recheck deadline and vacancy status on the official detail page immediately before publication.
- Never infer citizenship eligibility, funding amount, benefits, or required documents.
- Reject expired, withdrawn, duplicate, suspicious or unverifiable records.
- Approval must use the administrator review workflow so the review audit is retained.
- Past-deadline records must be individually checked for extensions, reopening or withdrawal before archival.
- No-deadline records must remain unpublished until the official page confirms the closing-date policy.

## Production release gate

- [ ] Google OAuth sign-in works end-to-end on the independent preview.
- [ ] Administrator can sign in and access source discovery and review.
- [ ] At least a small initial batch of opportunities has been manually checked against official detail pages.
- [ ] Public discovery shows only verified, current, approved records.
- [ ] Save, application tracking, profile and sign-out flows pass real-user tests.
- [ ] Privacy and terms pages are reviewed for the actual launch configuration.
- [ ] Production workflow is run only after all above gates pass.
