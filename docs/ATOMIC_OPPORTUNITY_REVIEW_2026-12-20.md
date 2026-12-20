# Atomic opportunity review — 20 December 2026

## Production change applied

Migration `20261220061026_make_opportunity_review_and_audit_atomic` was applied successfully to Supabase project `cnmnhqeewmxyjcncmriu`.

It adds two authenticated, administrator-only, SECURITY INVOKER Postgres RPCs:

- `approve_opportunity`: validates the signed-in admin, all four required checks, an HTTPS evidence URL and notes length; updates only a pending opportunity; and inserts the verification log in the same database transaction.
- `reject_opportunity`: validates the signed-in admin and optional HTTPS evidence; archives only a pending opportunity; and inserts the rejection log in the same transaction.

Both functions:
- Derive the reviewer identity from `auth.uid()`; they do not trust a client-supplied reviewer ID.
- Use a fixed empty search path and fully qualified table references.
- Are executable by `authenticated` only; execute privileges are revoked from `PUBLIC` and `anon`.
- Raise an error if the item is no longer pending, preventing stale review actions from being reported as successful.
- Roll back the opportunity update if the audit-log insert fails.

## Frontend integration

The independent-runtime Supabase helper now calls these RPCs instead of writing the audit log and opportunity status in separate HTTP requests. The admin page no longer passes a reviewer ID from the browser.

The opportunity detail edits are still saved as pending before approval. If the subsequent review RPC fails, those edits remain private in the pending queue and the item is not published.

## Verification boundary

The migration applied successfully and its version is recorded in Supabase. GitHub Actions must pass the frontend and serverless type-check/build after the client integration. A live authenticated admin approval/rejection test remains necessary before release; no test opportunity was published or rejected as part of this change.
