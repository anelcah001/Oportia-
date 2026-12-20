# Independent-runtime browser smoke test — 20 December 2026

## Scope

Read-only browser checks against https://independent-runtime.oportia-1zg.pages.dev on 20 December 2026. No account was used and no data was changed.

## First pass: regression found

The first anonymous smoke test found that the homepage and newsroom failed to load data with a Postgres `permission denied for table profiles` error. The cause was the profiles least-privilege migration revoking anonymous SELECT, while public RLS policies on opportunities/news consult profiles to distinguish administrators.

## Remediation

Applied `20261220060804_restore_anon_profile_select_for_rls_subqueries`, granting anon SELECT permission on profiles only. There is still no anonymous SELECT policy on profiles, and a SQL test executed as the `anon` role returned zero visible profile rows. The same test returned zero public verified/published opportunities and zero published news, matching the current editorial state.

## Retest results

### Homepage

- Page shell and navigation render.
- Search and all 14 category tiles render.
- Opportunity query completes without a permission error.
- The opportunity board shows a deliberate empty state: **0 opportunities shown** and “QUALITY BEFORE QUANTITY”.
- No error banner or permission failure is shown.

### Newsroom

- Newsroom loads without an error.
- It shows the intended editorial empty state: “The newsroom is being prepared.”
- No article content is currently published.

### Other public routes checked in the first pass

| Route | Result |
|---|---|
| `/how-it-works` | Content page loads |
| `/sign-in` | Sign-in form loads |
| `/sign-up` | Registration form loads |
| `/admin` | Signed-out administrator gate loads |

The initial `/news` error was retested after the database fix and now displays the intended empty state.

## Important limitation

These are public, signed-out browser checks. They do not prove sign-up email delivery, sign-in, password reset, member data isolation, authenticated profile editing, administrator discovery/enrichment/review, or publication flows. Those require controlled test accounts and an administrator session.

## Post-deployment preview retest — build #171 / preview deployment #7

After commit `81a3f51c1c724cf12cd39377ac26a647ef8a1e6f` passed CI and was deployed to the independent-runtime Pages preview, a second live browser test checked all six routes again.

| Route | Result |
|---|---|
| `/` | Loads; homepage, search, filters and 14 category tiles render |
| `/how-it-works` | Loads |
| `/sign-in` | Sign-in form renders |
| `/sign-up` | Registration form renders |
| `/news` | Editorial empty state renders |
| `/admin` | Signed-out admin gate renders |

The homepage opportunity query completed and showed the intended empty state (zero verified/published opportunities), without a loading spinner, permission error, white screen or visible JavaScript error. No account was used and no data was changed.

Validation:
- [GitHub build #171](https://github.com/anelcah001/Oportia-/actions/runs/50590638960): successful; 34 runtime tests passed, 0 failed; frontend and serverless type-checks, production build, SPA fallback check and artifact upload all passed.
- [Cloudflare preview deployment #7](https://github.com/anelcah001/Oportia-/actions/runs/50590638946): successful; build, tests, type-checks, SPA fallback and preview deploy all passed.
- Browser session: read-only post-deployment route smoke test.

This still does not cover authenticated member/admin flows, email delivery, password recovery, RLS isolation between two users, or live admin approval/rejection.
