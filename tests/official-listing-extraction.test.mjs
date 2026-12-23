import test from "node:test";
import assert from "node:assert/strict";
import { extractUnescoListings } from "../helpers/officialListingExtraction.ts";

test("extracts only official UNESCO vacancy detail links", () => {
  const html = `
    <tr><td><a href="/job/Paris-Programme-Officer/1380123457/">Programme Officer</a></td><td>Paris, France</td><td>Professional</td><td>P-3</td><td>15/01/2027</td></tr>
    <a href="https://careers.unesco.org/job/Nairobi-Data-Analyst/1380765432/">Data &amp; Analytics Specialist</a>
    <a href="https://evil.example/job/Fake/123456789/">Fake listing</a>
    <a href="/content/Working-at-UNESCO/">Working at UNESCO</a>
    <a href="/job/Paris-Programme-Officer/1380123457/">Programme Officer</a>
  `;
  const result = extractUnescoListings(html, "https://careers.unesco.org/go/All-jobs-openings/784002/50");
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "Programme Officer");
  assert.equal(result[0].externalId, "1380123457");
  assert.equal(result[0].location, "Paris, France");
  assert.equal(result[0].deadline, "2027-01-15T00:00:00.000Z");
  assert.equal(result[1].title, "Data & Analytics Specialist");
  assert.match(result[0].description, /not yet been independently extracted or verified/);
});

test("rejects non-UNESCO listing hosts", () => {
  assert.throws(() => extractUnescoListings('<a href="/job/Test/123456789">Test listing</a>', "https://example.com/jobs"));
});

test("ignores insecure and malformed detail URLs", () => {
  const html = '<a href="http://careers.unesco.org/job/Test/123456789">Test listing</a><a href="javascript:alert(1)">Bad link</a>';
  assert.deepEqual(extractUnescoListings(html, "https://careers.unesco.org/go/All-jobs-openings/784002/50"), []);
});
