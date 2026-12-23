import test from "node:test";
import assert from "node:assert/strict";
import { extractUnicefListings } from "../helpers/unicefListingExtraction.ts";

test("extracts official UNICEF job links and ignores duplicates/external hosts", () => {
  const html = '<article><a href="/jobs/construction-officer-no-1-ft-139156-managua-nicaragua-lacr-nicaragua"><h3>Construction Officer (NO-1), FT, #139156</h3></a></article><a href="https://evil.example/jobs/fake">Fake UNICEF vacancy</a><a href="/jobs/construction-officer-no-1-ft-139156-managua-nicaragua-lacr-nicaragua">Duplicate vacancy</a>';
  const result = extractUnicefListings(html, "https://jobs.unicef.org/jobs/search");
  assert.equal(result.length, 1);
  assert.equal(result[0].title, "Construction Officer (NO-1), FT, #139156");
  assert.match(result[0].url, /^https:\/\/jobs\.unicef\.org\/jobs\//);
  assert.match(result[0].description, /not yet been independently extracted or verified/);
  assert.equal(result[0].deadline, null);
});

test("rejects non-official UNICEF listing base URLs", () => {
  assert.throws(() => extractUnicefListings('<a href="/jobs/test">Test Vacancy</a>', "https://evil.example/jobs/search"));
});

test("rejects HTTP and non-job links", () => {
  const html = '<a href="http://jobs.unicef.org/jobs/fake">Unsafe Vacancy</a><a href="/jobs/search">Search Jobs</a><a href="https://evil.example/jobs/fake">External Vacancy</a>';
  assert.deepEqual(extractUnicefListings(html, "https://jobs.unicef.org/jobs/search"), []);
});
