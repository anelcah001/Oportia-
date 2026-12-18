# Oportia independent build blueprint

**Purpose:** prepare a reproducible, low-cost path away from the current hosted builder without disrupting production.

This document is based on the files currently recovered into this repository. It is an engineering handoff, not a claim that the app already builds independently.

## Verified application shape

- React + TypeScript page components.
- CSS Modules plus a global `base.css`.
- TanStack React Query for client-side data fetching.
- Lucide React icons.
- Zod request schemas and SuperJSON serialization for the two server endpoints.
- Existing Supabase project: `cnmnhqeewmxyjcncmriu` in West EU / Ireland.
- Browser-side Supabase REST/Auth wrapper in `helpers/supabase.tsx`.
- Admin server handlers: `endpoints/discover_POST.ts` and `endpoints/enrich_POST.ts`.
- Current public app remains `https://oportia.floot.app`.

## Recovered page groups

| Page source | Product area |
| --- | --- |
| `pages/_index.tsx` | Opportunity discovery, search, category and match feed |
| `pages/opportunity.$opportunityId.tsx` | Opportunity details |
| `pages/sign-in.tsx`, `pages/sign-up.tsx`, `pages/auth.callback.tsx` | Authentication |
| `pages/profile.tsx` | User profile and matching preferences |
| `pages/saved.tsx` | Saved opportunities |
| `pages/applications.tsx` | Application tracking |
| `pages/news.tsx` | Newsroom |
| `pages/how-it-works.tsx`, `pages/privacy.tsx`, `pages/terms.tsx` | Public information |
| `pages/admin*.tsx` | Admin review, discovery, guides, news and reports |

The exact router and page-layout conventions still need to be recovered from the source host before wiring a replacement runtime.

## Runtime dependency inventory (names only; versions intentionally not guessed)

Direct imports in the recovered source establish at least these packages:
- `react`, `react-dom`
- `@tanstack/react-query`
- `lucide-react`
- `zod`
- `superjson`

The complete dependency list must be generated from every source file and matched to the original host's exact dependency versions. Do not create a guessed lockfile and call it a faithful recovery.

## Required runtime contracts

The current admin client calls:
- `POST /_api/discover` — request body is SuperJSON-serialized and validated against a UUID `sourceId`.
- `POST /_api/enrich` — request body is SuperJSON-serialized and validated against a UUID `opportunityId`.

Both server handlers must retain their current authorization contract:
1. Require a bearer access token.
2. Validate the token with the existing Supabase Auth user endpoint.
3. Read the caller's `profiles.role`.
4. Require `role = admin`.
5. Keep imported records pending/unverified.
6. Never publish automatically.

The replacement host must preserve these routes or update the client and server together with regression tests.

## Configuration contract

The current source embeds only the Supabase URL and a publishable client key. For the independent host, move these into the host's public runtime/build configuration only after the original framework's environment-variable convention is verified.

Expected values:
- Supabase project URL: `https://cnmnhqeewmxyjcncmriu.supabase.co`
- Supabase publishable key: existing public publishable key, retained as a public client value.

Never place a Supabase service-role key in browser code, a public environment variable, or Git history. Do not rotate or replace project credentials as part of the hosting move.

Before traffic is switched, add the replacement domain to Supabase Auth's allowed redirect URL list. Keep the current production domain enabled during the transition.

## Release gates

- [ ] Recover original framework/router, package manifest, exact versions, lockfile, static assets and build scripts.
- [ ] Recover or faithfully recreate every route and page-layout association.
- [ ] Install from a clean environment using the lockfile.
- [ ] Typecheck, run all unit tests and produce a production build.
- [ ] Add runtime-compatible DNS/IP egress protection for server-side fetches; hostname string checks alone do not prevent DNS rebinding or private-IP resolution.
- [ ] Verify RLS policies and admin role checks against the existing Supabase project.
- [ ] Test sign-up, sign-in, callback, password reset, saved items, application tracking, admin review, discovery and enrichment.
- [ ] Confirm pending/unverified records remain unpublished until a human administrator completes checks and supplies evidence.
- [ ] Deploy a preview first; do not change the production URL until all gates pass.

## Current blockers

1. The GitHub backup still has no `package.json`, lockfile or build configuration.
2. The exact router/runtime and hosting-specific API route mapping are not yet recovered.
3. The full static asset and application source inventory remains incomplete.
4. DNS resolution and connection-target enforcement for server-side fetches needs a deployment-specific implementation and tests.

## Safe operating boundary

The existing Floot production application and Supabase project remain authoritative. Work in this repository is recovery and preparation only until the independent build is verified. No database recreation, destructive migration, automatic publishing or premature traffic switch.
