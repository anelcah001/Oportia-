import test from "node:test";
import assert from "node:assert/strict";
import { extractIomListings } from "../helpers/iomListingExtraction.ts";

test("extracts IOM Oracle job title, ID, location and application deadline", () => {
  const html = `
    <ul><li>
      <a href="/hcmUI/CandidateExperience/en/sites/CX_1001/job/23942"><h3>Senior Migration Health Programme Coordinator (P) - Expedited Recruitment</h3></a>
      <ul><li><posting-locations>Kinshasa, Democratic Republic of the Congo</posting-locations></li><li><p>Apply Before</p><p>12/26/2026</p></li></ul>
    </li></ul>`;
  const result = extractIomListings(html, "https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/jobs");
  assert.equal(result.length, 1);
  assert.equal(result[0].title, "Senior Migration Health Programme Coordinator (P) - Expedited Recruitment");
  assert.equal(result[0].externalId, "23942");
  assert.equal(result[0].location, "Kinshasa, Democratic Republic of the Congo");
  assert.equal(result[0].deadline, "2026-12-26T00:00:00.000Z");
});

test("rejects external, insecure and non-job links", () => {
  const html = '<a href="https://evil.example/hcmUI/CandidateExperience/en/sites/CX_1001/job/123">Fake Vacancy</a><a href="http://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/job/124">Unsafe Vacancy</a><a href="/hcmUI/CandidateExperience/en/sites/CX_1001/my-profile/sign-in">Sign in</a>';
  assert.deepEqual(extractIomListings(html, "https://fa-evlj-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/jobs"), []);
});

test("rejects a non-official IOM Oracle listing base", () => {
  assert.throws(() => extractIomListings('<a href="/job/1">Test vacancy</a>', "https://evil.example/jobs"));
});
