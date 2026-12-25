import test from "node:test";
import assert from "node:assert/strict";
import { cleanFeedTitle, extractFeedField, meaningfulFeedDescription, normalizeFeedItemUrl } from "../helpers/feedNormalization.ts";

const trusted = new Set(["careers.who.int", "www.who.int"]);

test("upgrades HTTP item links only on the trusted WHO host", () => {
  assert.equal(
    normalizeFeedItemUrl("http://careers.who.int/careersection/intern/jobdetail.ftl?job=2605454", trusted),
    "https://careers.who.int/careersection/intern/jobdetail.ftl?job=2605454"
  );
});

test("rejects HTTP links on untrusted hosts and unsafe destinations", () => {
  assert.equal(normalizeFeedItemUrl("http://evil.example/apply", trusted), null);
  assert.equal(normalizeFeedItemUrl("https://localhost/apply", trusted), null);
  assert.equal(normalizeFeedItemUrl("javascript:alert(1)", trusted), null);
});

test("replaces punctuation-only feed descriptions with safe source context", () => {
  assert.equal(
    meaningfulFeedDescription(".", "World Health Organization Careers"),
    "Imported from the official World Health Organization Careers feed. Review the original listing for full details."
  );
  assert.equal(meaningfulFeedDescription("Apply online before the deadline.", "WHO"), "Apply online before the deadline.");
});

test("repairs common UTF-8 punctuation mojibake in feed titles", () => {
  assert.equal(cleanFeedTitle("Internship â€” Vaccine Surveillance"), "Internship — Vaccine Surveillance");
});


test("extracts department and duty station from official UN feed metadata", () => {
  const metadata = "Level : CON Job ID : 289749 Job Network : Job Family : Environmental Affairs Department/Office : United Nations Environment Programme Duty Station : PARIS Staffing Exercise : undefined Recruitment Type : Consultant Posted Date : 12/03/2026";
  assert.equal(extractFeedField(metadata, "Department/Office", ["Duty Station", "Staffing Exercise", "Recruitment Type", "Posted Date", "Deadline"]), "United Nations Environment Programme");
  assert.equal(extractFeedField(metadata, "Duty Station", ["Staffing Exercise", "Recruitment Type", "Posted Date", "Deadline"]), "PARIS");
  assert.equal(extractFeedField("Department/Office : undefined Duty Station : NAIROBI", "Department/Office", ["Duty Station"]), null);
});


test("extracts the closing date from UN Careers RSS description metadata", async () => {
  const { extractFeedDeadline } = await import("../helpers/feedNormalization.ts");
  assert.equal(extractFeedDeadline("Department/Office : UNEP Duty Station : NAIROBI Deadline : 12/30/2026"), "2026-12-30T23:59:59.000Z");
  assert.equal(extractFeedDeadline("Deadline : 01/04/2027"), "2027-01-04T23:59:59.000Z");
  assert.equal(extractFeedDeadline("Deadline : 01/05/2027 23:59:59 PM (New York time)"), "2027-01-05T23:59:59.000Z");
  assert.equal(extractFeedDeadline("Deadline : 12/30/2026 23:59:59 PM (New York time)"), "2026-12-30T23:59:59.000Z");
  assert.equal(extractFeedDeadline("Deadline : 02/30/2027 23:59:59 PM (New York time)"), null);
  assert.equal(extractFeedDeadline("Deadline : undefined"), null);
  assert.equal(extractFeedDeadline("No deadline field"), null);
});
