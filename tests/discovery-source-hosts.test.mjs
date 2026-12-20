import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const endpoint = await readFile(new URL("../endpoints/discover_POST.ts", import.meta.url), "utf8");

test("WHO source may use its official Stellis careers RSS host", () => {
  assert.match(endpoint, /sourceHome\.hostname\s*===\s*"www\.who\.int"\)\s*approvedFeedHosts\.add\("careers\.who\.int"\)/);
  assert.match(endpoint, /if\s*\(!approvedFeedHosts\.has\(new URL\(feedUrl\)\.hostname\)\)/);
});


test("discovery authenticates the caller and checks the administrator role before fetching a source", () => {
  const authCheck = endpoint.indexOf('/auth/v1/user');
  const adminCheck = endpoint.indexOf('profiles[0]?.role !== "admin"');
  const sourceRead = endpoint.indexOf('/rest/v1/oportia_sources');
  const externalFetch = endpoint.indexOf('await fetch(feedUrl');
  assert.ok(authCheck >= 0 && adminCheck > authCheck && sourceRead > adminCheck);
  assert.ok(externalFetch > sourceRead);
});

test("discovery uses the configured source feed URL, not a caller-supplied URL", () => {
  assert.match(endpoint, /sourceResponse\s*=\s*await fetch\([^\n]*oportia_sources/);
  assert.match(endpoint, /safeFeedUrl\(source\.feed_url\)/);
  assert.doesNotMatch(endpoint, /safeFeedUrl\(input\.(?:url|feedUrl|feed_url)\)/);
});

test("discovery rejects unapproved feed hosts and redirects", () => {
  assert.match(endpoint, /approvedFeedHosts\.has\(new URL\(feedUrl\)\.hostname\)/);
  assert.match(endpoint, /redirect:\s*"manual"/);
  assert.match(endpoint, /status >= 300 && apiResponse\.status < 400/);
});

test("discovery applies a request timeout to the Grants.gov API", () => {
  assert.match(endpoint, /AbortSignal\.timeout\(20000\)/);
});
