# Oportia standalone runtime blueprint

Status: architecture inventory complete; implementation and clean build still pending.

## 1. Target runtime

Use a Vite + React SPA for the browser application and a small Node HTTP server for the two existing server endpoints. Keep the current Supabase project as the system of record and keep Supabase Auth for user accounts. Do not provision Floot Auth or a second database.

Why this is the lowest-risk first extraction:
- The source is already React 19 + TypeScript + CSS Modules.
- The route filenames follow a simple deterministic route convention.
- The frontend already talks directly to Supabase Auth and PostgREST.
- Only two backend endpoints are present: discovery and official-page enrichment.
- No runtime component imports a Floot application SDK; the remaining platform-specific dependency is the push service-worker/delivery setup.

## 2. Route manifest

Floot page naming uses dots as path separators and a dollar-prefixed segment as a dynamic parameter. Standalone route map:

| Source page | Public route |
| --- | --- |
| `pages/_index.tsx` | `/` |
| `pages/admin.tsx` | `/admin` |
| `pages/admin.guides.tsx` | `/admin/guides` |
| `pages/admin.news.tsx` | `/admin/news` |
| `pages/admin.reports.tsx` | `/admin/reports` |
| `pages/applications.tsx` | `/applications` |
| `pages/auth.callback.tsx` | `/auth/callback` |
| `pages/forgot-password.tsx` | `/forgot-password` |
| `pages/how-it-works.tsx` | `/how-it-works` |
| | `pages/news.tsx` | `/news` |
| `pages/opportunity.$opportunityId.tsx` | `/opportunity/:opportunityId` |
| `pages/privacy.tsx` | `/privacy` |
| `pages/profile.tsx` | `/profile` |
| `pages/reset-password.tsx` | `/reset-password` |
| `pages/saved.tsx` | `/saved` |
| `pages/sign-in.tsx` | `/sign-in` |
| `pages/sign-up.tsx` | `/sign-up` |
| `pages/terms.tsx` | `/terms` |

All existing `*.pageLayout.tsx` files export an empty array. The global wrapper currently lives in `components/_globalContextProviders.tsx`, not in per-route layouts. There is a `member.pageLayout.tsx` and stylesheet, but no `pages/member.tsx`; therefore no `/member` route is included in the standalone route table.

## 3. Global application providers

Recreate the wrapper in `components/_globalContextProviders.tsx` at the SPA root:
1. TanStack QueryClientProvider (1-minute stale time).
2. ThemeModeProvider.
3. ScrollToHashElement, which depends on React Router location.
4. TooltipProvider.
5. Toaster.
6. Push-message listeners only after the push subsystem is replaced or deliberately disabled.

Mount exactly once around the Router. Import `base.css` once at the entry point. Preserve CSS Modules and the existing public page styling.

## 4. Backend API contract

| Existing endpoint | Method + path | Authentication |
| --- | --- | --- |
| `endpoints/discover_POST.ts` | `POST /_api/discover` | Supabase bearer session + `profiles.role = admin` |
| `endpoints/enrich_POST.ts` | `POST /_api/enrich` | Supabase bearer session + `profiles.role = admin` |

Keep the current request/response schemas and superjson wire format during the first extraction so existing page callers need minimal changes. The Node adapter must:
- impose a small bounded request-body size;
- pass only the original Authorization bearer token to the endpoint handler;
- return the handler's status, headers and body without changing the response;
- apply request timeouts and safe error handling;
- never expose database credentials or a Supabase service-role key to the browser.

The existing endpoints use the Supabase publishable key plus the caller's bearer token, and check the user's admin role before doing privileged discovery/enrichment work. Re-test this on the new host.

## 5. Dependency baseline

The Floot source's resolved dependency map is recorded in `static/__dev/dependencies.json`. Relevant exact versions include:
- React / React DOM 19.2.7
- React Router 8.5.3 (the `react-router-dom` alias resolves to `react-router@8.5.3`)
- TanStack React Query 5.76.1
- Zod 4.6.7
- SuperJSON 2.2.2
- Recharts 3.10.1
- Lucide React ^0.477.0
- Sonner ^2.0.1
- Radix UI primitives listed in the dependency map

The source dependency map does not include a standalone bundler, Node server adapter or lockfile. Add those only as part of a tested standalone setup. Do not claim reproducibility until a lockfile has been generated and a clean install/build has passed.

## 6. Floot-specific functionality to replace

- Push registration currently registers `/floot-push-sw.js`, uses the Floot-generated VAPID public key, and assumes the Floot push service-worker/native integration. This must be replaced with an independently hosted service worker and a push delivery service under Oportia's control, or disabled with a clear product decision. The standalone branch temporarily pauses profile push controls and does not mount Floot push listeners. The existing `push_subscriptions` rows should not be deleted.
- Native notifications expect Capacitor/Firebase Messaging or Capacitor Push Notifications globals. An independent Android/iOS build needs its own Capacitor setup and the owner's Firebase/APNs credentials/configuration.
- The current project preview, hosting, serverless endpoints and native packaging are Floot-hosted. The replacement must provide its own web hosting, API hosting, deployment pipeline and mobile packaging.

## 7. Supabase continuity requirements

- Keep the existing Supabase URL/project and publishable key configuration; do not rotate or replace credentials as part of the extraction.
- Keep Supabase Auth users, profile IDs, roles, opportunities, sources, categories, saved opportunities, applications, guides, newsroom data, reports and push subscriptions intact.
- Confirm RLS policies and grants with anonymous, normal-user and admin test identities before public cutover.
- Add the new production and preview origins to Supabase Auth redirect URLs before testing email confirmation/password reset.
- Do not copy a service-role key or database password into GitHub, Vite variables or browser code.

## 8. Release sequence

1. Build the Vite entry point, route table and root provider tree.
2. Add the standalone Node API adapter and port the two endpoints without weakening auth checks.
3. Replace Floot push integration with a documented independent push implementation.
4. Generate and commit the lockfile; add CI for clean install, typecheck, tests and production build.
5. Test every route, Supabase auth flow, admin checks, feed import, enrichment, saved items and applications.
6. Deploy to a preview domain and test from Android and desktop.
7. Only after sign-off, update Supabase redirect URLs and switch the public domain.
8. Keep the Floot site available as rollback until the standalone version is stable.

## 9. Explicit non-goals for the first extraction

- No database migration.
- No change to opportunity verification/publishing rules.
- No redesign or rewrite of the page UI.
- No new user identity provider.
- No production cutover before the standalone app is proven.
