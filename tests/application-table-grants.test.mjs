import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const grants = await readFile(
  new URL("../supabase/migrations/20261220080000_harden_application_table_grants.sql", import.meta.url),
  "utf8",
);
const restore = await readFile(
  new URL("../supabase/migrations/20261220090000_restore_anon_profile_select_for_rls_policy_checks.sql", import.meta.url),
  "utf8",
);

test("anonymous access is revoked from private application tables", () => {
  for (const table of ["profiles", "saved_opportunities", "user_applications", "opportunities", "verification_logs", "oportia_sources", "push_subscriptions"]) {
    assert.match(grants, new RegExp("public\\." + table + "\\b"));
  }
  assert.match(grants, /REVOKE ALL ON TABLE[\\s\\S]*FROM anon/i);
});

test("anonymous visitors retain only public opportunity SELECT at table grant level", () => {
  assert.match(grants, /GRANT SELECT ON TABLE public\\.opportunities TO anon/i);
  assert.doesNotMatch(grants, /GRANT (?:INSERT|UPDATE|DELETE|ALL)[\\s\\S]*TO anon/i);
});

test("authenticated users lose non-application table privileges", () => {
  assert.match(grants, /REVOKE TRUNCATE, REFERENCES, TRIGGER[\\s\\S]*FROM authenticated/i);
});

test("profile table SELECT is restored only to support RLS policy subqueries", () => {
  assert.match(restore, /GRANT SELECT ON TABLE public\\.profiles TO anon/i);
  assert.doesNotMatch(restore, /CREATE POLICY|USING\\s*\\(true\\)/i);
});
