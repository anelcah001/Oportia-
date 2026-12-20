import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const client = await readFile(new URL("../helpers/supabase.tsx", import.meta.url), "utf8");
const applicationsPage = await readFile(new URL("../pages/applications.tsx", import.meta.url), "utf8");
const savedPage = await readFile(new URL("../pages/saved.tsx", import.meta.url), "utf8");

test("member list queries derive the owner from the stored session", () => {
  assert.match(client, /const userId = readSession\(\)\?\.user\?\.id;/);
  assert.match(client, /user_id: `eq\.\$\{userId\}`/);
  assert.match(client, /getApplications: \(\) =>/);
  assert.match(client, /getSaved: \(\) =>/);
});

test("application mutations filter by both record id and owner", () => {
  assert.match(client, /query: \{ id: `eq\.\$\{id\}`, user_id: `eq\.\$\{userId\}` \}/);
  assert.match(applicationsPage, /updateApplication\(row\.id,session\.user\.id/);
  assert.match(applicationsPage, /deleteApplication\(row\.id,session\.user\.id\)/);
});

test("saved-item deletion is scoped to the signed-in owner", () => {
  assert.match(client, /removeSaved: \(opportunityId: string, userId: string\).*user_id: `eq\.\$\{userId\}`/);
  assert.match(savedPage, /removeSaved\(id,session\.user\.id\)/);
});

test("signed-out pages do not issue member-list queries", () => {
  assert.match(client, /if \(!userId\) return Promise\.resolve\(\[\]\);/);
  assert.match(applicationsPage, /enabled:!!session\?\.access_token/);
  assert.match(savedPage, /enabled:!!session\?\.access_token/);
});

test("application notes are saved against the member-owned application", () => {
  assert.match(applicationsPage, /updateApplication\(row\.id,session\.user\.id,\{notes:/);
  assert.match(applicationsPage, /Your private notes/);
});
