import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const migration = await readFile(new URL("../supabase/migrations/20261220100000_harden_profile_mutation_privileges.sql", import.meta.url), "utf8");

test("profile mutations cannot grant users administrator privileges", () => {
  assert.match(migration, /REVOKE INSERT ON TABLE public\.profiles FROM anon, authenticated/i);
  assert.match(migration, /REVOKE INSERT \([\s\S]*?role[\s\S]*?\) ON TABLE public\.profiles FROM anon, authenticated/i);
  assert.match(migration, /REVOKE DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE public\.profiles/i);
  assert.match(migration, /REVOKE UPDATE ON TABLE public\.profiles FROM anon, authenticated/i);
});

test("members can update only ordinary profile fields", () => {
  const grant = migration.match(/GRANT UPDATE \(([\s\S]*?)\) ON TABLE public\.profiles TO authenticated/i)?.[1] || "";
  assert.match(grant, /full_name/);
  assert.match(grant, /nationality/);
  assert.match(grant, /preferred_countries/);
  assert.doesNotMatch(grant, /\brole\b|\bid\b|created_at|updated_at/);
});
