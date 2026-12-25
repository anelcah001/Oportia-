import test from "node:test";
import assert from "node:assert/strict";
import { extractWfpListings, normalizeWfpExternalPath } from "../helpers/wfpListingExtraction.ts";

test("extracts WFP official Workday vacancy links, requisitions and locations", () => {
  const html = `
    <ul>
      <li><a href="/en-US/recruiting/wfp/job_openings/job/Dadaab-Kenya-The-Republic-Of/Monitoring-Assistant_JR129509"><h3>Monitoring Assistant</h3></a><dl><dd>Dadaab, Kenya, The Republic Of</dd></dl></li>
      <li><a href="/en-US/recruiting/wfp/job_openings/job/Nairobi-Kenya/Management-Services-Associate_JR129326"><h3>Management Services Associate</h3></a><dl><dd>Nairobi, Kenya</dd></dl></li>
      <li><a href="https://evil.example/job/Fake_JR123456">Fake vacancy</a></li>
      <li><a href="/en-US/recruiting/wfp/job_openings/job/Dadaab-Kenya-The-Republic-Of/Monitoring-Assistant_JR129509"><h3>Monitoring Assistant</h3></a></li>
    </ul>`;
  const result = extractWfpListings(html, "https://wd3.myworkdaysite.com/recruiting/wfp/job_openings");
  assert.equal(result.length, 2);
  assert.equal(result[0].title, "Monitoring Assistant");
  assert.equal(result[0].externalId, "JR129509");
  assert.equal(result[0].location, "Dadaab, Kenya, The Republic Of");
  assert.equal(result[0].deadline, null);
  assert.match(result[0].description, /not yet been independently extracted or verified/);
});

test("rejects a non-WFP Workday listing base URL", () => {
  assert.throws(() => extractWfpListings('<a href="/job/Fake_JR123456">Fake vacancy</a>', "https://evil.example/jobs"));
});

test("ignores external and insecure WFP-looking vacancy links", () => {
  const html = '<a href="http://wd3.myworkdaysite.com/recruiting/wfp/job_openings/job/Fake_JR123456">Fake vacancy</a><a href="https://evil.example/recruiting/wfp/job_openings/job/Fake_JR123456">Fake vacancy</a>';
  assert.deepEqual(extractWfpListings(html, "https://wd3.myworkdaysite.com/recruiting/wfp/job_openings"), []);
});


test("normalizes Workday externalPath values to the public WFP vacancy route", () => {
  assert.equal(
    normalizeWfpExternalPath("/job/Nairobi-Kenya/Consultant-SBC_JR129563"),
    "https://wd3.myworkdaysite.com/en-US/recruiting/wfp/job_openings/job/Nairobi-Kenya/Consultant-SBC_JR129563"
  );
  assert.equal(
    normalizeWfpExternalPath("/en-US/recruiting/wfp/job_openings/job/Nairobi-Kenya/Consultant-SBC_JR129563"),
    "https://wd3.myworkdaysite.com/en-US/recruiting/wfp/job_openings/job/Nairobi-Kenya/Consultant-SBC_JR129563"
  );
});

test("rejects unsafe or non-vacancy Workday external paths", () => {
  assert.throws(() => normalizeWfpExternalPath("https://evil.example/job/Fake_JR123456"));
  assert.throws(() => normalizeWfpExternalPath("/job/Fake"));
});
