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

Email confirmation currently uses Supabase's built-in email sender, which has a strict low-volume limit. Do not turn off email confirmation to work around that limit. Google OAuth is the preferred low-cost sign-in path once the provider credentials are configured.

## Data-quality and publishing gate

- Imported feed records are drafts, not public opportunities.
- Every record must have a valid official source, current application URL, deadline or explicit no-deadline confirmation, organization, location/country where stated, eligibility, requirements and a useful description.
- Recheck deadline and vacancy status on the official detail page immediately before publication.
- Never infer citizenship eligibility, funding amount, benefits, or required documents.
- Reject expired, withdrawn, duplicate, suspicious or unverifiable records.
- Approval must use the administrator review workflow so the review audit is retained.

## Current known state (2026-12-24)

- 470 imported records in the database.
- 453 remain pending drafts; 17 are archived/rejected.
- 367 records have past deadlines; 19 have no deadline.
- UNESCO, WFP Workday, UNICEF and IOM Oracle listing extractors are implemented behind official-host validation and draft-only import rules. IOM and UNICEF listing-page dates are parsed where present; WFP currently supplies no closing date on its search listing, so detail-page review remains mandatory.
- The latest independent preview has passed build and deployed-route/API-guard smoke tests; newer IOM/UNICEF refinements must pass their own workflow before being treated as deployed.
- Public discovery is expected to show no records until approved, verified records exist.

## Production release gate

- [ ] Google OAuth sign-in works end-to-end on the independent preview.
- [ ] Administrator can sign in and access source discovery and review.
- [ ] At least a small initial batch of opportunities has been manually checked against official detail pages.
- [ ] Public discovery shows only verified, current, approved records.
- [ ] Save, application tracking, profile and sign-out flows pass real-user tests.
- [ ] Privacy and terms pages are reviewed for the actual launch configuration.
- [ ] Production workflow is run only after all above gates pass.
