import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(
  new URL("../supabase/migrations/20261220061026_make_opportunity_review_and_audit_atomic.sql", import.meta.url),
  "utf8",
);

function functionBody(name) {
  const start = migration.indexOf(`CREATE OR REPLACE FUNCTION public.${name}(`);
  assert.notEqual(start, -1, `missing ${name} RPC`);
  const end = migration.indexOf("$function$;", start);
  assert.notEqual(end, -1, `unterminated ${name} RPC`);
  return migration.slice(start, end);
}

test("approval RPC derives reviewer from auth and requires an administrator", () => {
  const body = functionBody("approve_opportunity");
  assert.match(body, /SECURITY INVOKER/i);
  assert.match(body, /SET search_path\s*=\s*''/i);
  assert.match(body, /auth\.uid\(\)/i);
  assert.match(body, /role\s*=\s*'admin'/i);
  assert.doesNotMatch(body, /p_reviewer_id/i);
});

test("approval requires all verification checks and HTTPS evidence", () => {
  const body = functionBody("approve_opportunity");
  for (const field of ["p_source_checked", "p_deadline_checked", "p_eligibility_checked", "p_requirements_checked"]) {
    assert.match(body, new RegExp(field + "\\s+IS DISTINCT FROM TRUE", "i"));
  }
  assert.match(body, /p_evidence_url\s*!~\s*'\^https:\/\//i);
});

test("approval changes only pending records and writes its audit log in the same transaction", () => {
  const body = functionBody("approve_opportunity");
  assert.match(body, /WHERE id = p_opportunity_id\s+AND verification_status = 'pending'/i);
  assert.match(body, /INSERT INTO public\.verification_logs/i);
  assert.match(body, /RETURN v_updated_id/i);
});

test("rejection is admin-only, pending-only, and atomically audited", () => {
  const body = functionBody("reject_opportunity");
  assert.match(body, /SECURITY INVOKER/i);
  assert.match(body, /auth\.uid\(\)/i);
  assert.match(body, /role\s*=\s*'admin'/i);
  assert.match(body, /WHERE id = p_opportunity_id\s+AND verification_status = 'pending'/i);
  assert.match(body, /INSERT INTO public\.verification_logs/i);
  assert.doesNotMatch(body, /p_reviewer_id/i);
});

test("both review RPCs are not executable by anon or PUBLIC", () => {
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.approve_opportunity\([\s\S]*?\) FROM PUBLIC, anon/i);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.approve_opportunity\([\s\S]*?\) TO authenticated/i);
  assert.match(migration, /REVOKE ALL ON FUNCTION public\.reject_opportunity\([\s\S]*?\) FROM PUBLIC, anon/i);
  assert.match(migration, /GRANT EXECUTE ON FUNCTION public\.reject_opportunity\([\s\S]*?\) TO authenticated/i);
});
